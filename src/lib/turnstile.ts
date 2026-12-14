import "server-only";

/** Cloudflare Turnstile tells people from bots, mostly without showing anything. Off until both keys are set. */
export const isTurnstileOn = () =>
  Boolean(process.env.TURNSTILE_SECRET_KEY && process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY);

export async function passesTurnstile(token: unknown): Promise<boolean> {
  if (!isTurnstileOn()) return true;
  if (typeof token !== "string" || !token || token.length > 2048) return false;
  try {
    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({ secret: process.env.TURNSTILE_SECRET_KEY!, response: token }),
      signal: AbortSignal.timeout(5000),
    });
    const result = (await response.json()) as { success?: boolean; "error-codes"?: string[] };
    if (!result.success) console.warn("Turnstile refused a vote", result["error-codes"]);
    return result.success === true;
  } catch (error) {
    // Don't stop the battle if Cloudflare is down. The other limits still apply.
    console.error("Turnstile is unreachable", error);
    return true;
  }
}
