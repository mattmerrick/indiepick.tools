import { parse } from "node-html-parser";
import { BACKLINK_HOST } from "./config";

function resolve(href: string | undefined, base: string): URL | null {
  if (!href) return null;
  try {
    const url = new URL(href.trim(), base);
    return url.protocol === "https:" || url.protocol === "http:" ? url : null;
  } catch {
    return null;
  }
}

/** True if the HTML has an <a> whose link really goes to eight.tools. */
export function hasBacklink(html: string, pageUrl: string, host = BACKLINK_HOST): boolean {
  return parse(html)
    .querySelectorAll("a[href]")
    .some((a) => {
      const target = resolve(a.getAttribute("href"), pageUrl)?.hostname.toLowerCase();
      return target === host || target === `www.${host}`;
    });
}

/** Finds the favicon and social preview image. Only https, so pages never load mixed content. */
export function extractMeta(html: string, pageUrl: string) {
  const root = parse(html);
  const secure = (value: string | undefined) => {
    const url = resolve(value, pageUrl);
    return url?.protocol === "https:" && url.href.length <= 1000 ? url.href : null;
  };

  let og: string | null = null;
  for (const key of ["og:image:secure_url", "og:image", "twitter:image", "twitter:image:src"]) {
    const tag = root.querySelector(`meta[property="${key}"]`) ?? root.querySelector(`meta[name="${key}"]`);
    og = secure(tag?.getAttribute("content"));
    if (og) break;
  }

  const icons = root
    .querySelectorAll("link[rel]")
    .map((link) => ({
      rel: (link.getAttribute("rel") ?? "").toLowerCase().split(/\s+/),
      href: secure(link.getAttribute("href")),
    }))
    .filter((icon) => icon.href);
  const favicon =
    icons.find((i) => i.rel.includes("apple-touch-icon"))?.href ??
    icons.find((i) => i.rel.includes("icon"))?.href ??
    secure("/favicon.ico");

  return { favicon_url: favicon, og_image_url: og };
}

export const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
