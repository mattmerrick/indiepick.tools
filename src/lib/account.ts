import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { SITE_NAME, SITE_URL } from "./config";
import { db } from "./db";
import { emailButton, emailLayout, sendEmails } from "./email";

/**
 * Passwordless accounts. Supabase Auth stores the users and issues the one-time
 * tokens; we email the link and keep our own signed session cookie.
 */

const COOKIE = "ip_user";
const MAX_AGE = 60 * 60 * 24 * 30;

export interface Account {
  id: string;
  email: string;
}

const sha256 = (value: string) => createHash("sha256").update(value).digest();

const sign = (payload: string) =>
  createHmac("sha256", sha256(`indiepick-user-session:${process.env.SUPABASE_SERVICE_ROLE_KEY}`))
    .update(payload)
    .digest("base64url");

/** Creates the account if it's new, and emails a one-time sign-in link. */
export async function sendMagicLink(email: string, weekly: boolean): Promise<void> {
  const { data, error } = await db().auth.admin.generateLink({ type: "magiclink", email });
  if (error) throw new Error(error.message);
  const params = new URLSearchParams({
    token_hash: data.properties.hashed_token,
    type: data.properties.verification_type, // "signup" for a new address
  });
  if (weekly) params.set("weekly", "1");
  const link = `${SITE_URL}/auth/confirm?${params}`;
  const why = weekly ? "It also confirms your weekly email of the best new tools. " : "";
  await sendEmails([
    {
      to: email,
      subject: `Your ${SITE_NAME} sign-in link`,
      text: `Sign in to ${SITE_NAME}:\n${link}\n\n${why}The link works once and expires soon. If you didn't ask for it, ignore this email.`,
      html: emailLayout(
        `<p>Use this link to sign in and manage your listings.</p><p style="margin:24px 0">${emailButton(link, `Sign in to ${SITE_NAME}`)}</p><p style="color:#5a626c;font-size:14px">${why}The link works once and expires soon. If you didn't ask for it, ignore this email.</p>`,
      ),
    },
  ]);
}

/** Exchanges the link's token for an account. Returns null if it was used or has expired. */
export async function confirmMagicLink(tokenHash: string, type: string, weekly: boolean): Promise<Account | null> {
  // verifyOtp signs its client in as the user, so never run it on the shared db() client.
  const auth = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  }).auth;
  const { data, error } = await auth.verifyOtp({ token_hash: tokenHash, type });
  if (error || !data.user?.email) return null;

  const account = { id: data.user.id, email: data.user.email.toLowerCase() };
  const { error: profileError } = await db()
    .from("profiles")
    .upsert({ ...account, ...(weekly && { weekly_email: true }) });
  if (profileError) throw new Error(profileError.message);
  return account;
}

export async function startSession(account: Account) {
  const payload = Buffer.from(JSON.stringify({ ...account, exp: Date.now() + MAX_AGE * 1000 })).toString("base64url");
  (await cookies()).set(COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

export async function getAccount(): Promise<Account | null> {
  const [payload, signature] = ((await cookies()).get(COOKIE)?.value ?? "").split(".");
  if (!payload || !signature || !process.env.SUPABASE_SERVICE_ROLE_KEY) return null;
  if (!timingSafeEqual(sha256(signature), sha256(sign(payload)))) return null;
  const { id, email, exp } = JSON.parse(Buffer.from(payload, "base64url").toString()) as Account & { exp: number };
  return exp > Date.now() ? { id, email } : null;
}
