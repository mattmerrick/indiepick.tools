import { NextResponse } from "next/server";
import { db, isDbConfigured } from "@/lib/db";
import { apiError, readJson } from "@/lib/http";
import { clientIpHash, withinRateLimit } from "@/lib/rate-limit";
import { createUpgradeCheckout, isStripeConfigured } from "@/lib/stripe";
import type { Submission } from "@/lib/types";

/** Starts an upgrade for an existing listing: {"slug": "..."} returns {"checkout_url": "..."}. */
export async function POST(request: Request) {
  const body = (await readJson(request)) as { slug?: unknown } | null | undefined;
  if (typeof body?.slug !== "string") return apiError(400, "invalid_json", 'Send {"slug": "..."}.');
  if (!isStripeConfigured() || !isDbConfigured()) {
    return apiError(503, "payments_unavailable", "Upgrades aren't available right now.");
  }

  try {
    if (!(await withinRateLimit(`checkout:${clientIpHash(request.headers)}`, 20, 3600))) {
      return apiError(429, "rate_limited", "Too many attempts. Try again in an hour.");
    }
    const { data, error } = await db()
      .from("submissions")
      .select("*")
      .eq("slug", body.slug)
      .neq("status", "rejected")
      .maybeSingle();
    if (error) throw new Error(error.message);
    const listing = data as Submission | null;
    if (!listing) return apiError(404, "not_found", "No such listing.");
    if (listing.is_paid) return apiError(409, "already_paid", "This listing is already upgraded.");
    return NextResponse.json({ success: true, checkout_url: await createUpgradeCheckout(listing) });
  } catch (error) {
    console.error("Checkout failed", error);
    return apiError(502, "payments_unavailable", "We couldn't start checkout. Try again in a few minutes.");
  }
}
