import "server-only";
import { NextResponse } from "next/server";

/** Parses a small JSON body, or returns undefined if it is missing, too big or malformed. */
export async function readJson(request: Request, maxLength = 20_000): Promise<unknown> {
  if (Number(request.headers.get("content-length") ?? 0) > maxLength) return undefined;
  const text = await request.text();
  if (text.length > maxLength) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

export function apiError(status: number, error: string, message: string, extra: object = {}) {
  return NextResponse.json({ success: false, error, message, ...extra }, { status });
}
