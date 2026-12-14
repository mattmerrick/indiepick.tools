import "server-only";
import { NextResponse } from "next/server";

const MAX_BODY = 20_000;

/** Parses a small JSON body, or returns undefined if it is missing, too big or malformed. */
export async function readJson(request: Request): Promise<unknown> {
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY) return undefined;
  const text = await request.text();
  if (text.length > MAX_BODY) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

export function apiError(status: number, error: string, message: string, extra: object = {}) {
  return NextResponse.json({ success: false, error, message, ...extra }, { status });
}
