import { NextResponse } from "next/server";
import { isAiConfigured, suggestListing } from "@/lib/autofill";
import { isDbConfigured } from "@/lib/db";
import { apiError, readJson } from "@/lib/http";
import { clientIpHash, withinRateLimit } from "@/lib/rate-limit";
import { FetchPageError, fetchPage } from "@/lib/safe-fetch";
import { parsePublicUrl } from "@/lib/validate";

export const maxDuration = 30;

/** Ceiling on paid AI calls per day across all visitors. Past it, autofill uses page metadata. */
const AI_PER_DAY = 200;

/** {"url": "..."} returns suggested name, tagline, description and category. Nothing is saved. */
export async function POST(request: Request) {
  const body = (await readJson(request)) as { url?: unknown } | null | undefined;
  const url = parsePublicUrl(body?.url);
  if (!url) return apiError(422, "validation_failed", "Enter your site's URL first, for example https://example.com.");
  if (!isDbConfigured()) return apiError(503, "unavailable", "Autofill isn't available right now.");

  try {
    if (!(await withinRateLimit(`autofill:${clientIpHash(request.headers)}`, 15, 3600))) {
      return apiError(429, "rate_limited", "Too many tries. Fill in the form yourself, or come back in an hour.");
    }
    const page = await fetchPage(url.href);
    const useAi = isAiConfigured() && (await withinRateLimit("autofill-ai", AI_PER_DAY, 86400));
    return NextResponse.json({ success: true, listing: await suggestListing(page.html, page.finalUrl, useAi) });
  } catch (error) {
    if (error instanceof FetchPageError) {
      return apiError(422, "page_unreachable", `${error.message} Fill in the form yourself instead.`);
    }
    console.error("Autofill failed", error);
    return apiError(500, "server_error", "Autofill didn't work. Fill in the form yourself instead.");
  }
}
