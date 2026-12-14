-- Live visitors and stricter voting. Safe to run on an existing database.

-- One vote per device per listing, on top of the cookie and network limits.
-- device_hash is a keyed hash of the network and browser, never the raw values.
alter table public.upvotes add column if not exists device_hash text;
create unique index if not exists upvotes_device_key on public.upvotes (submission_id, device_hash);

create table if not exists public.presence (
  visitor text primary key,   -- the same kind of hash
  seen_at timestamptz not null default now()
);
create index if not exists presence_seen_idx on public.presence (seen_at);

alter table public.presence enable row level security;
revoke all on public.presence from anon, authenticated;
grant select, insert, update, delete on public.presence to service_role;

drop function if exists public.cast_upvote(text, uuid, text, integer);
drop function if exists public.cast_upvote(text, uuid, text, text, integer);

-- Voting is open only on the launch day, so every tool gets the same 24 hours.
-- outcome: 'counted' | 'duplicate' | 'network' | 'closed' | 'not_found'
create function public.cast_upvote(
  p_slug text, p_voter_id uuid, p_device_hash text, p_ip_hash text, p_ip_cap integer)
returns table (outcome text, total integer)
language plpgsql set search_path = '' as $$
declare
  v_id    uuid;
  v_total integer;
  v_day   date;
begin
  -- The row lock serialises votes on one listing, so the limits can't be raced.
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

  if exists (select 1 from public.upvotes u
             where u.submission_id = v_id and u.device_hash = p_device_hash)
     or (select count(*) from public.upvotes u
         where u.submission_id = v_id and u.ip_hash = p_ip_hash) >= p_ip_cap then
    return query select 'network'::text, v_total;
    return;
  end if;

  insert into public.upvotes (submission_id, voter_id, device_hash, ip_hash)
  values (v_id, p_voter_id, p_device_hash, p_ip_hash);

  update public.submissions set upvotes = upvotes + 1
  where id = v_id returning upvotes into v_total;

  return query select 'counted'::text, v_total;
end;
$$;

-- Marks a visitor as here (null for bots) and returns the state of the battle:
-- {"online": 3, "votes": {"slug": 5}, "recent": [{"slug", "name", "ago"}]}
create or replace function public.live_pulse(p_visitor text) returns jsonb
language plpgsql set search_path = '' as $$
declare
  v_today date := (now() at time zone 'utc')::date;
begin
  if p_visitor is not null then
    insert into public.presence as p (visitor) values (p_visitor)
    on conflict (visitor) do update set seen_at = now();
  end if;

  if random() < 0.02 then
    delete from public.presence where seen_at < now() - interval '1 hour';
  end if;

  return jsonb_build_object(
    'online', (select count(*) from public.presence where seen_at > now() - interval '50 seconds'),
    'votes', (select coalesce(jsonb_object_agg(s.slug, s.upvotes), '{}'::jsonb)
              from public.submissions s where s.status = 'approved' and s.launch_date = v_today),
    'recent', (select coalesce(jsonb_agg(r order by r.ago), '[]'::jsonb) from (
                 select s.slug, s.name, floor(extract(epoch from now() - u.created_at))::integer as ago
                 from public.upvotes u join public.submissions s on s.id = u.submission_id
                 where s.status = 'approved' and s.launch_date = v_today
                 order by u.created_at desc limit 4) r));
end;
$$;

revoke execute on function public.cast_upvote(text, uuid, text, text, integer) from public, anon, authenticated;
revoke execute on function public.live_pulse(text) from public, anon, authenticated;
grant execute on function public.cast_upvote(text, uuid, text, text, integer) to service_role;
grant execute on function public.live_pulse(text) to service_role;
