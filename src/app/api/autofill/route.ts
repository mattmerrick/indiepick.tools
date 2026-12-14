import { NextResponse } from "next/server";
import { isDbConfigured } from "@/lib/db";
import { extractMeta } from "@/lib/html";
import { apiError, readJson } from "@/lib/http";
import { guessFromPage } from "@/lib/page-text";
import { clientIpHash, withinRateLimit } from "@/lib/rate-limit";
import { FetchPageError, fetchPage } from "@/lib/safe-fetch";
import { parsePublicUrl } from "@/lib/validate";

export const maxDuration = 30;

/** {"url": "..."} returns what the page says about itself, and its icon. Nothing is saved. */
export async function POST(request: Request) {
  const body = (await readJson(request)) as { url?: unknown } | null | undefined;
  const url = parsePublicUrl(body?.url);
  if (!url) return apiError(422, "validation_failed", "Enter your site's URL first, for example https://example.com.");
  if (!isDbConfigured()) return apiError(503, "unavailable", "Autofill isn't available right now.");

  try {
    if (!(await withinRateLimit(`autofill:${clientIpHash(request.headers)}`, 30, 3600))) {
      return apiError(429, "rate_limited", "Too many tries. Fill in the form yourself, or come back in an hour.");
    }
    const { html, finalUrl } = await fetchPage(url.href);
    return NextResponse.json({
      success: true,
      listing: guessFromPage(html, finalUrl),
      logo_url: extractMeta(html, finalUrl).favicon_url,
    });
  } catch (error) {
    if (error instanceof FetchPageError) {
      return apiError(422, "page_unreachable", `${error.message} Fill in the form yourself instead.`);
    }
    console.error("Autofill failed", error);
    return apiError(500, "server_error", "Autofill didn't work. Fill in the form yourself instead.");
  }
}
