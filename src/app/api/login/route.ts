import { NextResponse } from "next/server";
import { sendMagicLink } from "@/lib/account";
import { isDbConfigured } from "@/lib/db";
import { isEmailConfigured } from "@/lib/email";
import { apiError, readJson } from "@/lib/http";
import { clientIpHash, withinRateLimit } from "@/lib/rate-limit";
import { parseEmail } from "@/lib/validate";

/** {"email": "...", "weekly": true} emails a sign-in link. "weekly" takes effect once the link is used. */
export async function POST(request: Request) {
  const body = (await readJson(request)) as { email?: unknown; weekly?: unknown } | null | undefined;
  const email = parseEmail(body?.email);
  if (!email) return apiError(422, "validation_failed", "Enter a valid email address.");
  if (!isDbConfigured() || !isEmailConfigured()) {
    return apiError(503, "unavailable", "Sign-in isn't available right now.");
  }

  try {
    // Per address too, so nobody can flood someone else's inbox.
    const allowed =
      (await withinRateLimit(`magic:${clientIpHash(request.headers)}`, 10, 3600)) &&
      (await withinRateLimit(`magic-to:${email}`, 3, 3600));
    if (!allowed) return apiError(429, "rate_limited", "Too many links requested. Check your inbox, or wait an hour.");
    await sendMagicLink(email, body?.weekly === true);
    return NextResponse.json({ success: true, message: `We sent a link to ${email}. It works once.` });
  } catch (error) {
    console.error("Magic link failed", error);
    return apiError(502, "email_failed", "We couldn't send the email. Try again in a few minutes.");
  }
}
