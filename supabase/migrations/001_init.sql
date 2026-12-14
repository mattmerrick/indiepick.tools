-- eight.tools schema.
--
-- All access goes through the Next.js server with the Supabase secret
-- (service-role) key. Row Level Security is on with no policies, so the public
-- anon/publishable key can read and write nothing. That matters because
-- submissions.contact_email is private.

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.submissions (
  id                  uuid primary key default gen_random_uuid(),
  slug                text not null,
  name                text not null check (char_length(name) between 1 and 60),
  url                 text not null check (url ~* '^https?://' and char_length(url) <= 500),
  -- Normalised host (plus path on shared hosts such as github.com). Used to
  -- reject duplicates.
  domain              text not null,
  tagline             text not null check (char_length(tagline) between 1 and 120),
  description         text not null check (char_length(description) between 1 and 2000),
  category            text not null,
  contact_email       text not null,

  tier                text not null default 'free' check (tier in ('free', 'paid')),
  status              text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),

  backlink_url        text not null check (backlink_url ~* '^https?://'),
  backlink_verified   boolean not null default false,
  backlink_checked_at timestamptz,
  backlink_note       text,

  is_paid             boolean not null default false,
  is_dofollow         boolean not null default false,
  is_featured         boolean not null default false,
  priority            boolean not null default false,

  favicon_url         text,
  og_image_url        text,
  upvotes             integer not null default 0 check (upvotes >= 0),

  stripe_session_id   text,
  stripe_payment_id   text,
  paid_at             timestamptz,

  approved_at         timestamptz,
  -- UTC day the listing went live. Null while an approved listing waits in line.
  launch_date         date,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),

  search_text         text generated always as
                        (lower(name || ' ' || tagline || ' ' || description || ' ' || domain)) stored
);

create unique index submissions_slug_key on public.submissions (slug);

-- One live listing per domain. Rejected rows don't count, so an owner can fix
-- the problem and resubmit.
create unique index submissions_active_domain_key
  on public.submissions (domain) where status <> 'rejected';

create index submissions_approved_idx
  on public.submissions (launch_date desc, upvotes desc) where status = 'approved';
create index submissions_launch_queue_idx
  on public.submissions (priority desc, approved_at) where status = 'approved' and launch_date is null;
create index submissions_queue_idx
  on public.submissions (status, priority desc, created_at);

-- Listings belong to whoever proves they own the contact email.
create index submissions_email_idx on public.submissions (contact_email);

-- One row per account that has signed in. Supabase Auth owns auth.users.
create table public.profiles (
  id                uuid primary key references auth.users (id) on delete cascade,
  email             text not null,
  weekly_email      boolean not null default false,   -- opt-in only
  unsubscribe_token uuid not null default gen_random_uuid(),
  last_weekly       date not null default '1970-01-01', -- last issue sent
  created_at        timestamptz not null default now()
);
create unique index profiles_unsubscribe_key on public.profiles (unsubscribe_token);
create index profiles_weekly_idx on public.profiles (last_weekly, id) where weekly_email;

create table public.upvotes (
  id            bigint generated always as identity primary key,
  submission_id uuid not null references public.submissions (id) on delete cascade,
  voter_id      uuid not null,   -- random id from an HTTP-only cookie
  ip_hash       text not null,   -- keyed hash, never the raw address
  created_at    timestamptz not null default now(),
  unique (submission_id, voter_id)
);
create index upvotes_ip_idx on public.upvotes (submission_id, ip_hash);

-- Fixed-window counters. Kept in Postgres because serverless functions do not
-- share memory.
create table public.rate_limits (
  key          text not null,
  window_start timestamptz not null,
  hits         integer not null default 1,
  primary key (key, window_start)
);
create index rate_limits_window_idx on public.rate_limits (window_start);

-- ---------------------------------------------------------------------------
-- Functions
-- ---------------------------------------------------------------------------

create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger submissions_updated_at
  before update on public.submissions
  for each row execute function public.set_updated_at();

-- Counts a hit and returns true while the caller is within the limit.
create function public.hit_rate_limit(p_key text, p_limit integer, p_window_seconds integer)
returns boolean
language plpgsql set search_path = '' as $$
declare
  v_window timestamptz := to_timestamp(
    floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  v_hits integer;
begin
  insert into public.rate_limits as r (key, window_start)
  values (p_key, v_window)
  on conflict (key, window_start) do update set hits = r.hits + 1
  returning r.hits into v_hits;

  -- Occasional cleanup, so no cron job is needed.
  if random() < 0.02 then
    delete from public.rate_limits where window_start < now() - interval '2 days';
  end if;

  return v_hits <= p_limit;
end;
$$;

-- Gives today's free launch slots to the approved listings next in line: paid
-- first, then whoever was approved earliest. Runs on homepage visits and on
-- approval, so no cron job is needed. Days are UTC.
create function public.fill_daily_launch(p_slots integer) returns void
language plpgsql set search_path = '' as $$
declare
  v_today date := (now() at time zone 'utc')::date;
  v_used  integer;
begin
  if not exists (select 1 from public.submissions
                 where status = 'approved' and launch_date is null) then
    return;
  end if;

  -- One caller at a time, so simultaneous visits can't overfill the day.
  perform pg_advisory_xact_lock(hashtext('eight.fill_daily_launch'));

  select count(*) into v_used from public.submissions
  where status = 'approved' and launch_date = v_today;

  update public.submissions set launch_date = v_today
  where id in (
    select id from public.submissions
    where status = 'approved' and launch_date is null
    order by priority desc, approved_at, id
    limit greatest(p_slots - v_used, 0)
  );
end;
$$;

-- Records one vote per cookie per listing, with a cap per IP so that clearing
-- cookies doesn't help much while people sharing an office can still vote.
-- Voting is open only on the launch day, so every tool gets the same 24 hours.
-- outcome: 'counted' | 'duplicate' | 'ip_cap' | 'closed' | 'not_found'
create function public.cast_upvote(p_slug text, p_voter_id uuid, p_ip_hash text, p_ip_cap integer)
returns table (outcome text, total integer)
language plpgsql set search_path = '' as $$
declare
  v_id    uuid;
  v_total integer;
  v_day   date;
begin
  -- The row lock serialises votes on one listing, so the cap can't be raced.
  select s.id, s.upvotes, s.launch_date into v_id, v_total, v_day
  from public.submissions s
  where s.slug = p_slug and s.status = 'approved' and s.launch_date is not null
  for update;

  if v_id is null then
    return query select 'not_found'::text, 0;
    return;
  end if;

  if v_day <> (now() at time zone 'utc')::date then
    return query select 'closed'::text, v_total;
    return;
  end if;

  if exists (select 1 from public.upvotes u
             where u.submission_id = v_id and u.voter_id = p_voter_id) then
    return query select 'duplicate'::text, v_total;
    return;
  end if;

  if (select count(*) from public.upvotes u
      where u.submission_id = v_id and u.ip_hash = p_ip_hash) >= p_ip_cap then
    return query select 'ip_cap'::text, v_total;
    return;
  end if;

  insert into public.upvotes (submission_id, voter_id, ip_hash)
  values (v_id, p_voter_id, p_ip_hash);

  update public.submissions set upvotes = upvotes + 1
  where id = v_id returning upvotes into v_total;

  return query select 'counted'::text, v_total;
end;
$$;

-- ---------------------------------------------------------------------------
-- Access
-- ---------------------------------------------------------------------------

alter table public.submissions enable row level security;
alter table public.profiles    enable row level security;
alter table public.upvotes     enable row level security;
alter table public.rate_limits enable row level security;

revoke all on public.submissions, public.profiles, public.upvotes, public.rate_limits from anon, authenticated;
revoke execute on function public.hit_rate_limit(text, integer, integer) from public, anon, authenticated;
revoke execute on function public.fill_daily_launch(integer) from public, anon, authenticated;
revoke execute on function public.cast_upvote(text, uuid, text, integer) from public, anon, authenticated;

-- Explicit, because newer Supabase projects don't grant these automatically.
grant usage on schema public to service_role;
grant select, insert, update, delete on public.submissions, public.profiles, public.upvotes, public.rate_limits to service_role;
grant execute on function public.hit_rate_limit(text, integer, integer) to service_role;
grant execute on function public.fill_daily_launch(integer) to service_role;
grant execute on function public.cast_upvote(text, uuid, text, integer) to service_role;
