-- The first three tools. Run this on launch day: approved tools go live the
-- next time someone opens the homepage, and their 24 hours start then.
-- Running it twice adds nothing.
--
-- To see them at /account, change the contact email to the one you sign in with.

insert into public.submissions
  (id, slug, name, url, domain, backlink_url, tagline, description, category,
   favicon_url, og_image_url, contact_email, status, approved_at)
select v.id::uuid, v.slug, v.name, 'https://' || v.domain || '/', v.domain, 'https://' || v.domain || '/',
       v.tagline, v.description, v.category, v.favicon_url, v.og_image_url,
       'hello@eight.tools', 'approved', '2026-01-01' -- ahead of everyone else in line
from (values
  ('00000000-0000-4000-8000-000000000001', 'matt-merrick', 'Matt Merrick', 'mattmerrick.com',
   '5,000 affiliate site ideas, already researched',
   'A searchable list of 5,000 affiliate site niches for people who want to skip the keyword research. Each one shows Google demand, typical Amazon prices, commission per sale and who you would have to outrank, plus first articles to write.',
   'Marketing', null, 'https://mattmerrick.com/og.png?v=25'),
  ('00000000-0000-4000-8000-000000000002', 'toysunder', 'ToysUnder', 'toysunder.com',
   'Toy and gift ideas for kids, sorted by budget',
   'Pick a budget, from under $10 to under $500, and see a curated set of toys for it. You can also browse by age and type, and there are fresh picks every day. Links go to Amazon.',
   'E-commerce', 'https://www.toysunder.com/apple-touch-icon.png', 'https://www.toysunder.com/en/opengraph-image'),
  ('00000000-0000-4000-8000-000000000003', 'babyrestock', 'BabyRestock', 'babyrestock.com',
   'Hourly price drops on diapers, formula and baby gear',
   'Tracks prices every hour for diapers, wipes, formula, bottles, strollers, car seats and more from the big brands. Sort by biggest discount, lowest price or lowest price per unit to find what is worth stocking up on today.',
   'E-commerce', null, 'https://www.babyrestock.com/opengraph-image')
) as v (id, slug, name, domain, tagline, description, category, favicon_url, og_image_url)
on conflict do nothing;
