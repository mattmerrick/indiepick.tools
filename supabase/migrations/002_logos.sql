-- Uploaded logos. Safe to run on an existing database.
-- Without an upload, a listing shows the site's favicon (favicon_url).

alter table public.submissions add column if not exists logo_url text;

-- Anyone can view the files. Only the server, with the secret key, can add or
-- delete them, because there are no storage policies for other roles.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('logos', 'logos', true, 307200, array['image/png', 'image/webp', 'image/jpeg'])
on conflict (id) do nothing;
