import "server-only";
import { createHmac } from "node:crypto";
import { db } from "./db";
import { networkOf } from "./network";

// Keyed, so a stored value can't be reversed by hashing every IPv4 address.
const hash = (value: string) =>
  createHmac("sha256", process.env.SUPABASE_SERVICE_ROLE_KEY ?? "")
    .update(value)
    .digest("hex")
    .slice(0, 32);

/**
 * On Vercel these headers are set by the platform and can't be spoofed. Behind
 * another proxy, make sure it overwrites x-forwarded-for.
 */
const clientNetwork = (headers: Headers) =>
  networkOf(
    headers.get("x-vercel-forwarded-for")?.split(",")[0].trim() ||
      headers.get("x-real-ip")?.trim() ||
      headers.get("x-forwarded-for")?.split(",")[0].trim() ||
      "",
  );

export const clientIpHash = (headers: Headers) => hash(`ip:${clientNetwork(headers)}`);

/** Network plus browser. Stays the same in a private window or after clearing cookies. */
export const clientDeviceHash = (headers: Headers) =>
  hash(`device:${clientNetwork(headers)}:${headers.get("user-agent") ?? ""}`);

export async function withinRateLimit(key: string, limit: number, windowSeconds: number) {
  const { data, error } = await db().rpc("hit_rate_limit", {
    p_key: key,
    p_limit: limit,
    p_window_seconds: windowSeconds,
  });
  if (error) throw new Error(error.message);
  return data === true;
}
