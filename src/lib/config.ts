/** Constants and env helpers that are safe to import from client and server. */

export const SITE_NAME = "IndiePick";

/** The domain a backlink has to point at. Fixed on purpose: badges live on other people's sites. */
export const BACKLINK_HOST = "indiepick.tools";
export const BACKLINK_URL = `https://${BACKLINK_HOST}`;

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || BACKLINK_URL).replace(/\/+$/, "");

export const BADGE_HTML = `<a href="${BACKLINK_URL}" target="_blank" rel="noopener"><img src="${BACKLINK_URL}/badge.svg" alt="Listed on IndiePick" width="180" height="48"></a>`;

export const CATEGORIES = [
  "AI",
  "SaaS",
  "Directories",
  "Dev Tools",
  "Productivity",
  "Marketing",
  "E-commerce",
  "Other",
] as const;
export type Category = (typeof CATEGORIES)[number];

export const categorySlug = (category: string) => category.toLowerCase().replace(/\s+/g, "-");

/** Accepts "Dev Tools", "dev tools" or "dev-tools". */
export function parseCategory(value: unknown): Category | null {
  if (typeof value !== "string") return null;
  const slug = categorySlug(value.trim());
  return CATEGORIES.find((c) => categorySlug(c) === slug) ?? null;
}

/** How many sites launch each UTC day. The rest wait in line, paid ones first. */
export const DAILY_SLOTS = 10;

export const LIMITS = { name: 60, tagline: 120, description: 2000, url: 500, email: 254 } as const;
