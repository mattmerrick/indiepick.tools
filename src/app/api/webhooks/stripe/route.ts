import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { db } from "@/lib/db";
import { stripe } from "@/lib/stripe";

export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret || !process.env.STRIPE_SECRET_KEY) {
    console.error("STRIPE_SECRET_KEY or STRIPE_WEBHOOK_SECRET is not set; Stripe will retry this event.");
    return NextResponse.json({ error: "Webhook not configured" }, { status: 500 });
  }

  let event: Stripe.Event;
  try {
    // The signature covers the exact bytes, so read text and not parsed JSON.
    event = stripe().webhooks.constructEvent(
      await request.text(),
      request.headers.get("stripe-signature") ?? "",
      secret,
    );
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  if (
    event.type === "checkout.session.completed" ||
    event.type === "checkout.session.async_payment_succeeded"
  ) {
    const session = event.data.object;
    const id = session.metadata?.submission_id;
    // Delayed methods such as bank debits complete unpaid and confirm later.
    // Sessions without our metadata belong to other products on the account.
    if (id && session.payment_status !== "unpaid") {
      // Same values every time, so Stripe's retries are harmless.
      const { data, error } = await db()
        .from("submissions")
        .update({
          tier: "paid",
          is_paid: true,
          is_dofollow: true,
          priority: true,
          paid_at: new Date(event.created * 1000).toISOString(),
          stripe_session_id: session.id,
          stripe_payment_id:
            typeof session.payment_intent === "string"
              ? session.payment_intent
              : (session.payment_intent?.id ?? null),
        })
        .eq("id", id)
        .select("id");
      if (error) {
        console.error("Could not record payment", session.id, error);
        return NextResponse.json({ error: "Database error" }, { status: 500 }); // Stripe retries
      }
      if (!data.length) {
        console.error(`Paid session ${session.id} has no submission ${id}; refund it in Stripe.`);
      }
    }
  }
  return NextResponse.json({ received: true });
}
