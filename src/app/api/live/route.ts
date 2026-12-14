import { NextResponse } from "next/server";
import { db, isDbConfigured } from "@/lib/db";
import { apiError } from "@/lib/http";
import { looksAutomated } from "@/lib/network";
import { clientDeviceHash } from "@/lib/rate-limit";

/** Open pages call this every 20 seconds. It counts the visitor and returns the live scores. */
export async function POST(request: Request) {
  if (!isDbConfigured()) return apiError(503, "unavailable", "Not available right now.");
  const visitor = looksAutomated(request.headers.get("user-agent")) ? null : clientDeviceHash(request.headers);
  const { data, error } = await db().rpc("live_pulse", { p_visitor: visitor });
  if (error) {
    console.error("Live pulse failed", error);
    return apiError(500, "server_error", "Not available right now.");
  }
  return NextResponse.json(data);
}
