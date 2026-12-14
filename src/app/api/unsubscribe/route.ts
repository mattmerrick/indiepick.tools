import { NextResponse } from "next/server";
import { SITE_URL } from "@/lib/config";
import { db } from "@/lib/db";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Called by our unsubscribe page, and directly by mail apps (RFC 8058 one-click). */
export async function POST(request: Request) {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  if (UUID.test(token)) {
    const { error } = await db().from("profiles").update({ weekly_email: false }).eq("unsubscribe_token", token);
    if (error) {
      console.error("Unsubscribe failed", error);
      return new Response("Something went wrong. Please try again.", { status: 500 });
    }
  }
  // Mail apps must not be redirected.
  if ((await request.text()).includes("One-Click")) return new Response("Unsubscribed");
  return NextResponse.redirect(`${SITE_URL}/unsubscribe?done=1`, 303);
}
