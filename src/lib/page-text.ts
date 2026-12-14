import { parse, type HTMLElement } from "node-html-parser";
import { LIMITS, type Category } from "./config";

export interface Suggestion {
  name: string;
  tagline: string;
  description: string;
  category: string;
}

/** Shortens at a word boundary. */
export function clip(value: string, max: number): string {
  const text = value.trim();
  const chars = [...text];
  if (chars.length <= max) return text;
  const cut = chars.slice(0, max - 1).join("");
  return `${cut.replace(/\s+\S*$/, "").replace(/[\s,;:.–—-]+$/, "")}…`;
}

const squash = (value: string | undefined) => (value ?? "").replace(/\s+/g, " ").trim();

function readMeta(root: HTMLElement) {
  const meta = (key: string) =>
    squash(
      (root.querySelector(`meta[property="${key}"]`) ?? root.querySelector(`meta[name="${key}"]`))?.getAttribute(
        "content",
      ),
    );
  return {
    title: squash(root.querySelector("title")?.text),
    siteName: meta("og:site_name") || meta("application-name"),
    ogTitle: meta("og:title"),
    // Sites often write a fuller text in one of these than in the others.
    description: [meta("description"), meta("og:description"), meta("twitter:description")].reduce((a, b) =>
      b.length > a.length ? b : a,
    ),
    keywords: meta("keywords"),
    paragraph:
      root
        .querySelectorAll("p")
        .map((p) => squash(p.text))
        .find((text) => text.length >= 60) ?? "",
    h1: squash(root.querySelector("h1")?.text),
  };
}

/** Words that point to a category. SaaS, Directories and the rest overlap a lot, so the most hits win. */
const CATEGORY_HINTS: [Category, RegExp][] = [
  ["AI", /\b(ai|a\.i\.|artificial intelligence|gpt|llms?|machine learning|chatbots?|ai-powered)\b/g],
  [
    "Dev Tools",
    /\b(developers?|api|sdk|open[- ]source|code|coding|framework|css|javascript|deploy(ment)?|database|cli)\b/g,
  ],
  ["E-commerce", /\b(e-?commerce|shopify|online (store|shop)s?|storefront|checkout|dropshipping|merchants?)\b/g],
  ["Marketing", /\b(marketing|marketers?|seo|newsletters?|social media|campaigns?|analytics|ads|landing pages?)\b/g],
  ["Directories", /\b(directory|directories|curated|collection of|launchpad)\b/g],
  [
    "Productivity",
    /\b(productivity|notes?|note-taking|to-?do|tasks?|calendar|focus|timer|whiteboards?|whiteboarding)\b/g,
  ],
  ["SaaS", /\b(saas|crm|invoic(es?|ing)|customers?|teams?|subscriptions?|dashboards?|workflows?|platform)\b/g],
];

/** The category the page's own summary points to, or "" when nothing does. */
export function guessCategory(text: string): Category | "" {
  let best: Category | "" = "";
  let most = 0;
  for (const [category, hints] of CATEGORY_HINTS) {
    const hits = new Set(text.toLowerCase().match(hints)).size;
    if (hits > most) [best, most] = [category, hits];
  }
  return best;
}

/** A first draft from what the page says about itself. The person checks it before submitting. */
export function guessFromPage(html: string, url: string): Suggestion {
  const meta = readMeta(parse(html));
  const host = new URL(url).hostname.replace(/^www\./, "");
  const title = meta.ogTitle || meta.title;
  const description = meta.description || meta.paragraph;
  const parts = title.split(/\s+[|–—·•-]\s+|:\s+/).filter(Boolean);
  // "Acme | Notes that sync" and "Notes that sync | Acme" are both common, so look for the part in the domain.
  const compact = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, "");
  const inDomain = parts.find((part) => compact(part) && compact(host).startsWith(compact(part)));
  const name = meta.siteName || inDomain || parts[0] || host;
  const rest = parts.filter((part) => part !== name).join(" - ");
  return {
    name: clip(name, LIMITS.name),
    tagline: clip(rest || meta.h1 || description, LIMITS.tagline),
    description: clip(description, LIMITS.description),
    category: guessCategory([title, meta.h1, description, meta.keywords].join(" ")),
  };
}
