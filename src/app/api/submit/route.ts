import { NextResponse } from "next/server";
import { submitSchema } from "@/lib/api-docs";
import { BADGE_HTML, SITE_URL } from "@/lib/config";
import { db, isDbConfigured } from "@/lib/db";
import { apiError, readJson } from "@/lib/http";
import { inspectSite } from "@/lib/inspect";
import { deleteLogo, saveLogo } from "@/lib/logo";
import { clientIpHash, withinRateLimit } from "@/lib/rate-limit";
import { createUpgradeCheckout, getUpgradePrice, isStripeConfigured } from "@/lib/stripe";
import type { Submission } from "@/lib/types";
import { slugify, validateSubmission, type SubmissionInput } from "@/lib/validate";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

const PER_HOUR = 10;
const MAX_BODY = 450_000; // room for a logo as base64

export async function GET() {
  return NextResponse.json({
    endpoint: `${SITE_URL}/api/submit`,
    method: "POST",
    content_type: "application/json",
    schema: submitSchema,
    badge_html: BADGE_HTML,
    paid_tier_price: await getUpgradePrice(),
    docs: `${SITE_URL}/llms.txt`,
  });
}

export async function POST(request: Request) {
  const body = await readJson(request, MAX_BODY);
  if (body === undefined) {
    return apiError(400, "invalid_json", "Send a JSON object with Content-Type: application/json.", {
      docs: `${SITE_URL}/llms.txt`,
    });
  }
  const parsed = validateSubmission(body);
  if (!parsed.ok) {
    return apiError(422, "validation_failed", "Some fields need fixing.", {
      fields: parsed.fields,
      docs: `${SITE_URL}/llms.txt`,
    });
  }
  if (!isDbConfigured()) return apiError(503, "unavailable", "Submissions aren't open yet.");
  if (parsed.value.tier === "paid" && !isStripeConfigured()) {
    return apiError(503, "payments_unavailable", "Paid upgrades aren't available right now. Nothing was saved.");
  }

  try {
    if (!(await withinRateLimit(`submit:${clientIpHash(request.headers)}`, PER_HOUR, 3600))) {
      return apiError(429, "rate_limited", "Too many submissions from this address. Try again in an hour.");
    }
    return await submit(parsed.value);
  } catch (error) {
    console.error("Submission failed", error);
    return apiError(500, "server_error", "Something went wrong on our side. Try again in a few minutes.");
  }
}

async function submit(input: SubmissionInput) {
  const existing = await findActive(input.domain);
  if (existing) return duplicate(existing, input);

  const inspection = await inspectSite(input.url, input.backlink_url);
  const { logo, ...fields } = input;
  const logo_url = logo && (await saveLogo(logo));
  const inserted = await insertSubmission({ ...fields, ...inspection, logo_url });
  if (!inserted) {
    await deleteLogo(logo_url);
    // Someone submitted the same site while we were fetching it.
    const winner = await findActive(input.domain);
    if (winner) return duplicate(winner, input);
    throw new Error("Insert conflicted but no active listing was found.");
  }

  let checkoutUrl: string | null = null;
  if (input.tier === "paid") {
    try {
      checkoutUrl = await createUpgradeCheckout(inserted);
    } catch (error) {
      console.error("Checkout failed", error);
      // Free the domain again, so the same request can simply be retried.
      await db().from("submissions").delete().eq("id", inserted.id);
      await deleteLogo(logo_url);
      return apiError(502, "payments_unavailable", "We couldn't start checkout. Nothing was saved, so please retry.");
    }
  }

  const message = checkoutUrl
    ? "Saved. Complete payment at checkout_url to go to the front of the line for review and the daily battle."
    : inserted.backlink_verified
      ? "Saved, and your backlink is verified. A person reviews every listing before it goes live, and yours gets a dofollow link for as long as the backlink stays up."
      : "Saved, but we didn't find your backlink yet. Add badge_html to your site and leave it there to get a dofollow link; it is checked again on approval. No need to resubmit.";

  return NextResponse.json(
    {
      success: true,
      slug: inserted.slug,
      status: inserted.status,
      tier: inserted.tier,
      backlink_required: input.tier === "free",
      backlink_verified: inserted.backlink_verified,
      backlink_note: inserted.backlink_note,
      badge_html: BADGE_HTML,
      checkout_url: checkoutUrl,
      listing_url_once_approved: `${SITE_URL}/tool/${inserted.slug}`,
      message,
    },
    { status: 201 },
  );
}

async function findActive(domain: string): Promise<Submission | null> {
  const { data, error } = await db()
    .from("submissions")
    .select("*")
    .eq("domain", domain)
    .neq("status", "rejected")
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data as Submission | null;
}

/** Returns null when the domain was taken in the meantime. */
async function insertSubmission(
  row: Omit<SubmissionInput, "logo"> & Awaited<ReturnType<typeof inspectSite>> & { logo_url: string | null },
): Promise<Submission | null> {
  const base = slugify(row.name, row.domain);
  for (let attempt = 0; attempt < 5; attempt++) {
    const slug = attempt === 0 ? base : `${base}-${Math.random().toString(36).slice(2, 6)}`;
    const { data, error } = await db()
      .from("submissions")
      .insert({ ...row, slug })
      .select("*")
      .single();
    if (!error) return data as Submission;
    if (error.code !== "23505") throw new Error(error.message);
    if (error.message.includes("active_domain")) return null;
  }
  throw new Error("Could not find a free slug.");
}

/** Asking for the paid tier on a known, unpaid listing continues to checkout instead of failing. */
async function duplicate(existing: Submission, input: SubmissionInput) {
  if (input.tier === "paid" && !existing.is_paid) {
    return NextResponse.json({
      success: true,
      slug: existing.slug,
      status: existing.status,
      tier: "paid",
      checkout_url: await createUpgradeCheckout(existing),
      message: "This site was already submitted. Its details are unchanged; pay at checkout_url to upgrade it.",
    });
  }
  const live = existing.status === "approved" && existing.launch_date !== null;
  return apiError(
    409,
    "duplicate_domain",
    live
      ? "This site is already listed."
      : existing.status === "approved"
        ? "This site is approved and in line for the daily battle."
        : "This site was already submitted and is waiting for review.",
    {
      slug: existing.slug,
      status: existing.status,
      listing_url: live ? `${SITE_URL}/tool/${existing.slug}` : null,
    },
  );
}
