# eight.tools

Eight new indie websites, apps and tools go head to head every day, and visitors pick the winner. Built for [eight.tools](https://eight.tools). People submit through a form, and AI assistants submit through one JSON request. Every listing waits for approval in an admin panel.

Next.js (App Router), TypeScript, Tailwind CSS, Supabase Postgres, Stripe Checkout.

| Path | What it is |
| --- | --- |
| `/` | Today's battle, last winner, featured, earlier launches, category filter, search |
| `/tool/[slug]` | A listing, with its upvote, Visit and upgrade buttons |
| `/submit` | Submission form |
| `POST /api/submit` | Submission API for bots (`GET` returns the schema) |
| `POST /api/checkout` | Starts an upgrade for an existing listing |
| `/llms.txt` | Instructions for AI assistants |
| `/account` | An owner's listings, after signing in by email link |
| `/admin` | Review queue |

## 1. Set up Supabase

1. Create a project at [supabase.com](https://supabase.com/dashboard).
2. Open **SQL Editor**, paste all of [`001_init.sql`](supabase/migrations/001_init.sql) and run it once. Then do the same with [`002_logos.sql`](supabase/migrations/002_logos.sql), which adds uploaded logos, and [`003_live_battle.sql`](supabase/migrations/003_live_battle.sql), which adds live visitors and stricter voting. With the Supabase CLI, `supabase link` and then `supabase db push` does the same.
   On launch day, run [`seed.sql`](supabase/seed.sql) too. It puts the first three tools in line.
3. Copy the **Project URL**, and the **secret key** (or the legacy `service_role` key) from the project's API key settings.

Row Level Security is on with no policies, so the public key can't read anything. Only the server, with the secret key, can.

## 2. Run it locally

Needs Node.js 20.18.1 or newer.

```bash
npm install
cp .env.example .env.local   # then fill it in
npm run dev
```

Open http://localhost:3000. Supabase and `ADMIN_PASSWORD` are enough to start. Without Stripe keys, everything works except paid upgrades.

Other commands: `npm run build`, `npm run typecheck`, `npm run lint`, `npm test`.

Try the API:

```bash
curl -X POST http://localhost:3000/api/submit \
  -H "Content-Type: application/json" \
  -d '{"name":"My Tool","url":"https://example.com","tagline":"Does one thing well","description":"A longer description.","category":"Dev Tools","contact_email":"me@example.com"}'
```

Then approve it at http://localhost:3000/admin.

## 3. Set up Stripe

Start in test mode (a sandbox) and repeat with live keys when you launch.

1. Copy your secret key into `STRIPE_SECRET_KEY`.
2. Choose how to set the price:
   - `UPGRADE_PRICE_CENTS=800` charges $8. Nothing to create in Stripe.
   - Or create a product with a **one-time** price and put its `price_...` ID in `STRIPE_PRICE_ID`. The site shows the amount from Stripe. This wins if both are set.
3. To test webhooks locally, use the [Stripe CLI](https://docs.stripe.com/stripe-cli):

   ```bash
   stripe login
   stripe listen --forward-to localhost:3000/api/webhooks/stripe
   ```

   Put the `whsec_...` value it prints into `STRIPE_WEBHOOK_SECRET` and restart `npm run dev`. Pay with card `4242 4242 4242 4242`, any future date and any CVC.
4. For production, add a webhook endpoint in the Stripe dashboard after you deploy:
   - URL: `https://eight.tools/api/webhooks/stripe`
   - Events: `checkout.session.completed` and `checkout.session.async_payment_succeeded`
   - Copy its signing secret into `STRIPE_WEBHOOK_SECRET` on Vercel and redeploy.

If you use `www` or a redirect, give Stripe the final address. Stripe doesn't follow redirects.

Refunds are manual. Refund in Stripe, then turn Dofollow off in `/admin` if the listing stays up.

## 4. Set up accounts, the bot check and the weekly email

All optional, but turn the bot check on before you launch. The site hides what isn't configured.

1. **Email.** Create a [Resend](https://resend.com) account, verify `eight.tools` with the DNS records it shows, and set `RESEND_API_KEY` and `EMAIL_FROM`. Accounts use Supabase Auth, but the app sends the link itself, so there is no email template or redirect URL to set up in Supabase. Email sign-ups must be allowed there, which is the default.
2. **Bot check.** Add a Turnstile widget for `eight.tools` at [dash.cloudflare.com](https://dash.cloudflare.com), and set `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY`. The first is baked in at build time, so redeploy after adding it.
3. **Weekly email.** Set `CRON_SECRET` and `POSTAL_ADDRESS`. [`vercel.json`](vercel.json) runs the job daily at about 14:00 UTC. To test it:

   ```bash
   curl -H "Authorization: Bearer YOUR_CRON_SECRET" http://localhost:3000/api/cron/weekly
   ```

## 5. Deploy to Vercel

1. Push this repository to GitHub.
2. At [vercel.com/new](https://vercel.com/new), import it. The defaults are right.
3. Add every variable from `.env.example`, with `NEXT_PUBLIC_SITE_URL=https://eight.tools`. This one is baked in at build time, so redeploy if you change it.
4. Deploy.

### Connect eight.tools

1. In the Vercel project, open **Settings > Domains** and add `eight.tools` and `www.eight.tools`. Keep `eight.tools` as the main one and redirect `www` to it.
2. At your domain registrar, add the DNS records Vercel shows you (an A record for the root, a CNAME for `www`).
3. Wait for both to show as valid. HTTPS is set up for you.

### After the first deploy

- `https://eight.tools/llms.txt` loads and shows the right price.
- `https://eight.tools/badge.svg` loads. Other sites embed it.
- Submit a site, approve it, and see it on the homepage.
- Make one real payment, confirm the listing turns **Paid** in `/admin`, and refund it.

## What "$0 a month" depends on

- **Vercel Hobby is for non-commercial use.** Selling upgrades is commercial, so Vercel's terms call for a Pro plan once you take payments. Check [their fair use guidelines](https://vercel.com/docs/limits/fair-use-guidelines).
- **Supabase pauses free projects that have been idle for about a week.** Regular visits keep it awake. If it pauses, restore it from the dashboard.
- **Stripe** has no monthly fee and takes a cut of each payment.

- **Resend** is free up to 100 emails a day and 3,000 a month. The weekly email sends 80 a day and continues the next day, so past about 500 subscribers you need a paid plan and a higher `NEWSLETTER_DAILY_LIMIT`.
- **Logos** are stored in Supabase Storage, 1 GB of which is free. Each one is a few dozen kilobytes.

## How it behaves

- **Votes.** One per browser cookie, one per device (network plus browser, so a private window doesn't help) and three per network. An IPv6 /64 counts as one network. Scripts that identify themselves are refused, and with Turnstile on, every vote needs a one-time proof from Cloudflare. No login means none of this is absolute: a determined person with many real connections can still cheat.
- **Live visitors** are real. Open, visible pages check in every 20 seconds, and the count covers the last 50. The same request returns the scores, so the board reorders by itself.
- **Autofill** reads the name, tagline, description, category and icon from the submitted site's own page. There is no AI and no cost. Sites that build their page with JavaScript may give it little to work with.
- **Logos.** A listing shows the site's favicon unless the owner uploads a logo, which the browser shrinks to 256 px first.
- **Accounts.** Nobody needs one to submit. After a web submission we email a sign-in link, and whoever opens it sees every listing with that contact email. API submissions send no email; those owners sign in at `/login`.
- **Weekly email** goes only to people who ticked the box or subscribed, and then opened the link. Each issue has the eight most upvoted launches of the week before.

- **Link rules.** [`outbound-link.tsx`](src/components/outbound-link.tsx) decides `rel` from `is_dofollow`. Payment turns it on. Approving a free listing checks its backlink and turns it on only if the link is there. **Re-check Backlink** turns it off if the link has gone (or the page can't be reached) and back on when it returns. An admin can override it with the Dofollow button.
- **Backlinks are not re-checked on a schedule.** Use Re-check Backlink now and then.
- **Search risk.** Google's spam policies cover both paid dofollow links and excessive link exchanges, so either tier can affect rankings for both sites.
- **Daily battle.** Up to eight approved tools go live per UTC day, ranked by upvotes. Votes count only on the launch day, so each tool gets the same 24 hours. The top one shows as the last winner on the homepage. Paid sites go first, then the earliest approved. If today has room, an approved site launches at once; otherwise it waits. The first homepage visit after midnight UTC launches the next ones. Change the number with `DAILY_SLOTS` in [`config.ts`](src/lib/config.ts).
- **Featured** shows up to three listings you mark Featured, once their launch day is over.
- **Payment** sets `is_paid`, `is_dofollow` and `priority`. It never approves or features a listing.
- **Unpaid upgrades.** If someone picks the paid tier and leaves checkout, the row stays in Pending as "Chose paid, not paid yet". Submitting the same URL with the paid tier again goes back to checkout.
- **Duplicates.** One live or pending listing per domain. On shared hosts such as github.com the path counts too. Rejected sites can resubmit.
- **Backlink checks** read the HTML the server returns and don't run JavaScript. They refuse private network addresses.
- **Rate limits** live in Postgres: per IP, 10 submissions, 20 checkouts and 60 votes an hour, and 10 admin logins per 15 minutes. One vote per browser per listing, and at most three per IP. IP addresses are stored only as keyed hashes.
