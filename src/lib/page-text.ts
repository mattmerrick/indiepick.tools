import { parse, type HTMLElement } from "node-html-parser";
import { LIMITS } from "./config";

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
    description: meta("description") || meta("og:description") || meta("twitter:description"),
    h1: squash(root.querySelector("h1")?.text),
  };
}

/** The page as text for the model. The top of a landing page says what the product is, so the rest is left out. */
export function describePage(html: string): string {
  const root = parse(html);
  const meta = readMeta(root);
  root.querySelectorAll("script, style, noscript, svg, template, iframe").forEach((node) => node.remove());
  const body = squash((root.querySelector("body") ?? root).structuredText).slice(0, 8000);
  return `Title: ${meta.title}\nSite name: ${meta.siteName}\nMeta description: ${meta.description}\n\n${body}`;
}

/** Best effort without AI. The category is left for the person to choose. */
export function guessFromPage(html: string, url: string): Suggestion {
  const meta = readMeta(parse(html));
  const host = new URL(url).hostname.replace(/^www\./, "");
  const title = meta.ogTitle || meta.title;
  const parts = title.split(/\s+[|–—·•-]\s+|:\s+/).filter(Boolean);
  // "Acme | Notes that sync" and "Notes that sync | Acme" are both common, so look for the part in the domain.
  const compact = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, "");
  const inDomain = parts.find((part) => compact(part) && compact(host).startsWith(compact(part)));
  const name = meta.siteName || inDomain || parts[0] || host;
  const rest = parts.filter((part) => part !== name).join(" - ");
  return {
    name: clip(name, LIMITS.name),
    tagline: clip(rest || meta.h1 || meta.description, LIMITS.tagline),
    description: clip(meta.description, LIMITS.description),
    category: "",
  };
}
