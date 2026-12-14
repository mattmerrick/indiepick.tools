import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { db, isDbConfigured } from "@/lib/db";
import { apiError, readJson } from "@/lib/http";
import { looksAutomated } from "@/lib/network";
import { clientDeviceHash, clientIpHash, withinRateLimit } from "@/lib/rate-limit";
import { passesTurnstile } from "@/lib/turnstile";

const COOKIE = "ip_voter";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Different devices on one network that may vote for a listing, so an office isn't locked out. */
const PER_IP_PER_LISTING = 3;

export async function POST(request: NextRequest) {
  const body = (await readJson(request)) as { slug?: unknown; token?: unknown } | null | undefined;
  if (typeof body?.slug !== "string") return apiError(400, "invalid_json", 'Send {"slug": "..."}.');
  if (!isDbConfigured()) return apiError(503, "unavailable", "Voting isn't open yet.");

  if (looksAutomated(request.headers.get("user-agent")))
    return apiError(403, "bots_cannot_vote", "Only people can vote.");

  const cookie = request.cookies.get(COOKIE)?.value;
  const voterId = cookie && UUID.test(cookie) ? cookie : randomUUID();

  try {
    const ipHash = clientIpHash(request.headers);
    if (!(await withinRateLimit(`vote:${ipHash}`, 60, 3600))) {
      return apiError(429, "rate_limited", "That's a lot of votes. Try again in an hour.");
    }
    if (!(await passesTurnstile(body.token))) {
      return apiError(403, "check_failed", "We couldn't confirm you're a person. Reload the page and try again.");
    }
    const { data, error } = await db()
      .rpc("cast_upvote", {
        p_slug: body.slug,
        p_voter_id: voterId,
        p_device_hash: clientDeviceHash(request.headers),
        p_ip_hash: ipHash,
        p_ip_cap: PER_IP_PER_LISTING,
      })
      .single();
    if (error) throw new Error(error.message);
    const { outcome, total } = data as { outcome: string; total: number };

    if (outcome === "not_found") return apiError(404, "not_found", "No such listing.");
    if (outcome === "closed") {
      return apiError(409, "voting_closed", "Voting on this one has closed.", { upvotes: total });
    }
    if (outcome === "network") {
      return apiError(429, "rate_limited", "You or someone on your network already voted for this one.", {
        upvotes: total,
      });
    }

    const response = NextResponse.json({ success: true, counted: outcome === "counted", upvotes: total });
    if (voterId !== cookie) {
      response.cookies.set(COOKIE, voterId, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 365,
      });
    }
    return response;
  } catch (error) {
    console.error("Upvote failed", error);
    return apiError(500, "server_error", "Your vote didn't go through. Try again.");
  }
}
