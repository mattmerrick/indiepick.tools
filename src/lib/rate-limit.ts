import "server-only";
import { createHmac } from "node:crypto";
import { db } from "./db";

/**
 * On Vercel these headers are set by the platform and can't be spoofed. Behind
 * another proxy, make sure it overwrites x-forwarded-for.
 */
export function clientIpHash(headers: Headers): string {
  const ip =
    headers.get("x-vercel-forwarded-for")?.split(",")[0].trim() ||
    headers.get("x-real-ip")?.trim() ||
    headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    "unknown";
  // Keyed, so the stored value can't be reversed by hashing every IPv4 address.
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  return createHmac("sha256", key).update(`ip:${ip}`).digest("hex").slice(0, 32);
}

export async function withinRateLimit(key: string, limit: number, windowSeconds: number) {
  const { data, error } = await db().rpc("hit_rate_limit", {
    p_key: key,
    p_limit: limit,
    p_window_seconds: windowSeconds,
  });
  if (error) throw new Error(error.message);
  return data === true;
}
