import "server-only";
import { BACKLINK_HOST, BADGE_HTML, CATEGORIES, DAILY_SLOTS, LIMITS, SITE_URL } from "./config";

/** Single source for the machine-readable docs: GET /api/submit and /llms.txt. */
export const submitSchema = {
  type: "object",
  required: ["name", "url", "tagline", "description", "category", "contact_email"],
  properties: {
    name: { type: "string", maxLength: LIMITS.name, description: "Product or site name." },
    url: { type: "string", format: "uri", maxLength: LIMITS.url, description: "Public http(s) URL of the site." },
    tagline: { type: "string", maxLength: LIMITS.tagline, description: "One line on what it does." },
    description: { type: "string", maxLength: LIMITS.description, description: "Plain text. Line breaks are kept." },
    category: { type: "string", enum: [...CATEGORIES] },
    contact_email: { type: "string", format: "email", description: "The owner's email. Never shown publicly." },
    backlink_url: {
      type: "string",
      format: "uri",
      description: "Optional. Page on the same site that carries the eight.tools link. Defaults to url.",
    },
    logo: {
      type: "string",
      description: "Optional. PNG, JPG or WebP as a base64 data URL, 300 KB at most. Defaults to the site's favicon.",
    },
    tier: { type: "string", enum: ["free", "paid"], default: "free" },
  },
};

export function llmsTxt(price: string): string {
  const example = {
    name: "Acme Notes",
    url: "https://acmenotes.com",
    tagline: "Plain-text notes that sync everywhere",
    description: "Acme Notes is a fast, offline-first notes app for people who like plain text.",
    category: "Productivity",
    contact_email: "owner@acmenotes.com",
    tier: "free",
  };
  return `# eight.tools

> Eight new indie websites, apps and tools go head to head every day, and visitors vote for the winner. Every listing is reviewed by a person before it goes live. AI assistants are welcome to submit on behalf of a site's owner, in one request, with no account, API key or CAPTCHA.

## Submit a site

POST ${SITE_URL}/api/submit
Content-Type: application/json

Before submitting, make sure the owner wants the listing, and use their real contact email. Ask them for any required field you don't know.

### Fields

- name (string, required): max ${LIMITS.name} characters
- url (string, required): public http(s) URL, max ${LIMITS.url} characters
- tagline (string, required): max ${LIMITS.tagline} characters
- description (string, required): plain text, max ${LIMITS.description} characters
- category (string, required): one of ${CATEGORIES.map((c) => `"${c}"`).join(", ")}
- contact_email (string, required): the owner's email, never shown publicly
- backlink_url (string, optional): page on the same site that carries the eight.tools link; defaults to url
- logo (string, optional): PNG, JPG or WebP as a base64 data URL, 300 KB at most; defaults to the site's favicon
- tier (string, optional): "free" (default) or "paid"

### JSON Schema

\`\`\`json
${JSON.stringify(submitSchema, null, 2)}
\`\`\`

### Example

\`\`\`bash
curl -X POST ${SITE_URL}/api/submit \\
  -H "Content-Type: application/json" \\
  -d '${JSON.stringify(example)}'
\`\`\`

## The daily battle

Up to ${DAILY_SLOTS} tools launch per UTC day and compete for upvotes. Voting closes at midnight UTC, and the most upvoted tool wins the day. Approved sites launch in order of approval, paid ones first. When a day is full, the rest wait for the next one.

## Tiers

### Free ($0)

The owner adds a link to https://${BACKLINK_HOST} on their site. Any <a> tag pointing at ${BACKLINK_HOST} counts, as long as it is in the HTML the server returns (links added later by JavaScript are not seen). In return, the outbound link on eight.tools is dofollow while the backlink is verified, and nofollow otherwise.

Badge to paste into the site:

\`\`\`html
${BADGE_HTML}
\`\`\`

The page is checked once during submission. If the badge isn't there yet the submission is still saved, with "backlink_verified": false. Give the owner the snippet; the link is checked again on approval, so don't resubmit.

### Paid (${price}, one-time)

Send "tier": "paid". The site goes to the front of the line for review and for the daily battle. It also gets a dofollow link with no backlink needed. The response contains checkout_url, a Stripe Checkout page. Give that URL to the owner so they can pay; don't pay without their say-so. Payment does not guarantee approval.

To upgrade a listing that already exists, POST {"slug": "<listing slug>"} to ${SITE_URL}/api/checkout, which also returns checkout_url.

## Responses

201, saved and waiting for review:

\`\`\`json
{
  "success": true,
  "slug": "acme-notes",
  "status": "pending",
  "tier": "free",
  "backlink_verified": false,
  "backlink_note": "No link to ${BACKLINK_HOST} in the page's HTML.",
  "badge_html": "<a href=...>",
  "checkout_url": null,
  "message": "..."
}
\`\`\`

200: you asked for the paid tier on a site that was already submitted. Its details are unchanged and checkout_url upgrades it.

Errors have the form {"success": false, "error": "<code>", "message": "..."}:

- 400 invalid_json: the body isn't valid JSON
- 409 duplicate_domain: the site is already listed or waiting for review; don't retry
- 422 validation_failed: see "fields" for a message per field, fix them and retry
- 429 rate_limited: wait an hour and retry
- 502 or 503 payments_unavailable: checkout can't be started; nothing was saved

## Pages

- [Home](${SITE_URL}/): today's battle and past ones
- [Submit form](${SITE_URL}/submit): the same submission for humans
- [API description as JSON](${SITE_URL}/api/submit): GET returns the schema above
`;
}
