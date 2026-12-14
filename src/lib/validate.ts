import ipaddr from "ipaddr.js";
import { CATEGORIES, LIMITS, parseCategory, type Category } from "./config";
import type { Tier } from "./types";

/** An uploaded logo, already decoded. */
export interface Logo {
  type: "image/png" | "image/webp" | "image/jpeg";
  bytes: Buffer;
}

export interface SubmissionInput {
  name: string;
  url: string;
  domain: string;
  tagline: string;
  description: string;
  category: Category;
  contact_email: string;
  backlink_url: string;
  tier: Tier;
  logo: Logo | null;
}

export type FieldErrors = Record<string, string>;

/** Hosts where many unrelated products live, so the path is part of the identity. */
const SHARED_HOSTS = new Set([
  "github.com",
  "gitlab.com",
  "apps.apple.com",
  "play.google.com",
  "chromewebstore.google.com",
  "addons.mozilla.org",
  "marketplace.visualstudio.com",
  "npmjs.com",
  "pypi.org",
  "huggingface.co",
  "gumroad.com",
]);

const bareHost = (host: string) =>
  host
    .toLowerCase()
    .replace(/\.$/, "")
    .replace(/^www\./, "");

/** Returns the address in lower case, so one person is always one account. */
export function parseEmail(value: unknown): string | null {
  const email = typeof value === "string" ? value.trim().toLowerCase() : "";
  return email.length <= LIMITS.email && /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/.test(email) ? email : null;
}

/** Returns a normalised public http(s) URL, or null. "example.com" becomes "https://example.com/". */
export function parsePublicUrl(value: unknown): URL | null {
  if (typeof value !== "string") return null;
  let raw = value.trim();
  if (!raw || raw.length > LIMITS.url) return null;
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(raw)) raw = `https://${raw}`;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  if (url.username || url.password || url.port) return null;
  const host = url.hostname;
  if (!host.includes(".") || host.startsWith("[") || ipaddr.isValid(host)) return null;
  if (/\.(localhost|local|internal|test|invalid|example|onion)$/i.test(host)) return null;
  url.hash = "";
  return url.href.length <= LIMITS.url ? url : null;
}

/** The key used to detect duplicate submissions. */
export function domainKey(url: URL): string {
  const host = bareHost(url.hostname);
  if (!SHARED_HOSTS.has(host)) return host;
  const path = url.pathname.replace(/\/+$/, "").toLowerCase();
  const id = url.searchParams.get("id") ?? url.searchParams.get("itemName");
  return `${host}${path}${id ? `?id=${id.toLowerCase()}` : ""}`;
}

/** A backlink has to be on the submitted site: same host, a subdomain, or its parent. */
export function isSameSite(site: URL, backlink: URL): boolean {
  const a = bareHost(site.hostname);
  const b = bareHost(backlink.hostname);
  // Store pages can't carry a badge, so those owners may point at their own site.
  return a === b || a.endsWith(`.${b}`) || b.endsWith(`.${a}`) || SHARED_HOSTS.has(a);
}

export const MAX_LOGO_BYTES = 300 * 1024;

/** Reads a base64 data URL. The type comes from the bytes, not from what the sender claims. */
export function parseLogo(value: unknown): Logo | null {
  const base64 =
    typeof value === "string" ? /^data:image\/[a-z+.-]+;base64,([A-Za-z0-9+/]+=*)$/.exec(value)?.[1] : null;
  if (!base64) return null;
  const bytes = Buffer.from(base64, "base64");
  if (bytes.length > MAX_LOGO_BYTES) return null;
  const head = bytes.toString("latin1", 0, 12);
  if (head.startsWith("\x89PNG\r\n\x1a\n")) return { type: "image/png", bytes };
  if (head.startsWith("RIFF") && head.endsWith("WEBP")) return { type: "image/webp", bytes };
  if (head.startsWith("\xff\xd8\xff")) return { type: "image/jpeg", bytes };
  return null;
}

const CONTROL_CHARS = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g;

export function validateSubmission(
  body: unknown,
): { ok: true; value: SubmissionInput } | { ok: false; fields: FieldErrors } {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return { ok: false, fields: { body: "Send a JSON object." } };
  }
  const input = body as Record<string, unknown>;
  const fields: FieldErrors = {};

  const text = (key: "name" | "tagline" | "description", multiline = false) => {
    const raw = input[key];
    let value = typeof raw === "string" ? raw.replace(CONTROL_CHARS, "").trim() : "";
    value = multiline ? value.replace(/\r\n?/g, "\n").replace(/\n{3,}/g, "\n\n") : value.replace(/\s+/g, " ");
    // Count code points, as Postgres char_length does.
    const length = [...value].length;
    if (!length) fields[key] = "Required.";
    else if (length > LIMITS[key]) fields[key] = `Max ${LIMITS[key]} characters (got ${length}).`;
    return value;
  };

  const name = text("name");
  const tagline = text("tagline");
  const description = text("description", true);

  const url = parsePublicUrl(input.url);
  if (!url) fields.url = "Must be a public http(s) URL, for example https://example.com.";

  const category = parseCategory(input.category);
  if (!category) fields.category = `Must be one of: ${CATEGORIES.join(", ")}.`;

  const email = parseEmail(input.contact_email);
  if (!email) fields.contact_email = "Must be a valid email address. It is never shown publicly.";

  const tier = input.tier === undefined || input.tier === null || input.tier === "" ? "free" : input.tier;
  if (tier !== "free" && tier !== "paid") fields.tier = 'Must be "free" or "paid".';

  const logo = parseLogo(input.logo);
  if (input.logo && !logo) fields.logo = "Must be a PNG, JPG or WebP image as a base64 data URL, 300 KB at most.";

  let backlink = url;
  if (typeof input.backlink_url === "string" ? input.backlink_url.trim() : input.backlink_url != null) {
    backlink = parsePublicUrl(input.backlink_url);
    if (!backlink) fields.backlink_url = "Must be a public http(s) URL.";
    else if (url && !isSameSite(url, backlink)) fields.backlink_url = "Must be a page on the submitted site.";
  }

  if (Object.keys(fields).length || !url || !backlink || !category || !email) return { ok: false, fields };
  return {
    ok: true,
    value: {
      name,
      url: url.href,
      domain: domainKey(url),
      tagline,
      description,
      category,
      contact_email: email,
      backlink_url: backlink.href,
      tier: tier as Tier,
      logo,
    },
  };
}

export function slugify(name: string, fallback: string): string {
  const clean = (s: string) =>
    s
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60)
      .replace(/-+$/, "");
  return clean(name) || clean(fallback) || "listing";
}
