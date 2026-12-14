import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const COOKIE = "ip_admin";
const MAX_AGE = 60 * 60 * 24 * 7;

const sha256 = (value: string) => createHash("sha256").update(value).digest();

export const isAdminConfigured = () => Boolean(process.env.ADMIN_PASSWORD);

export function passwordMatches(attempt: string): boolean {
  const password = process.env.ADMIN_PASSWORD;
  // Hash first: timingSafeEqual needs equal lengths.
  return Boolean(password) && timingSafeEqual(sha256(attempt), sha256(password!));
}

/** Keyed from the password, so changing ADMIN_PASSWORD signs everyone out. */
function sign(expires: string): string {
  return createHmac("sha256", sha256(`indiepick-admin-session:${process.env.ADMIN_PASSWORD}`))
    .update(expires)
    .digest("base64url");
}

export async function startAdminSession() {
  const expires = String(Date.now() + MAX_AGE * 1000);
  (await cookies()).set(COOKIE, `${expires}.${sign(expires)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/admin",
    maxAge: MAX_AGE,
  });
}

export async function endAdminSession() {
  (await cookies()).delete({ name: COOKIE, path: "/admin" });
}

export async function isAdmin(): Promise<boolean> {
  if (!isAdminConfigured()) return false;
  const [expires, signature] = ((await cookies()).get(COOKIE)?.value ?? "").split(".");
  if (!expires || !signature) return false;
  return timingSafeEqual(sha256(signature), sha256(sign(expires))) && Number(expires) > Date.now();
}
