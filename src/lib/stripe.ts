import "server-only";
import Stripe from "stripe";
import { db } from "./db";
import { SITE_NAME, SITE_URL } from "./config";
import type { Submission } from "./types";

let client: Stripe | undefined;

export const isStripeConfigured = () => Boolean(process.env.STRIPE_SECRET_KEY);

export function stripe(): Stripe {
  if (!process.env.STRIPE_SECRET_KEY) throw new Error("STRIPE_SECRET_KEY is not set.");
  client ??= new Stripe(process.env.STRIPE_SECRET_KEY);
  return client;
}

function configuredCents() {
  const cents = Number(process.env.UPGRADE_PRICE_CENTS);
  return Number.isInteger(cents) && cents >= 50 ? cents : 1500;
}

const format = (cents: number, currency: string) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: cents % 100 ? 2 : 0,
  }).format(cents / 100);

let priceCache: { label: string; expires: number } | undefined;

/** The price shown on the site, read from Stripe when STRIPE_PRICE_ID is set so the two can't drift. */
export async function getUpgradePrice(): Promise<string> {
  const priceId = process.env.STRIPE_PRICE_ID;
  if (!priceId || !isStripeConfigured()) return format(configuredCents(), "usd");
  if (priceCache && priceCache.expires > Date.now()) return priceCache.label;
  try {
    const price = await stripe().prices.retrieve(priceId);
    const label = format(price.unit_amount ?? configuredCents(), price.currency);
    priceCache = { label, expires: Date.now() + 60 * 60 * 1000 };
    return label;
  } catch (error) {
    console.error("Could not load STRIPE_PRICE_ID", error);
    return format(configuredCents(), "usd");
  }
}

type CheckoutListing = Pick<Submission, "id" | "slug" | "name" | "launch_date" | "stripe_session_id">;

/**
 * Returns a Checkout URL for a listing, reusing a session that is still open so
 * one listing is hard to pay for twice.
 *
 * Anyone can open checkout for a listing, so the session must never carry the
 * owner's contact_email.
 */
export async function createUpgradeCheckout(listing: CheckoutListing): Promise<string> {
  if (listing.stripe_session_id) {
    const previous = await stripe()
      .checkout.sessions.retrieve(listing.stripe_session_id)
      .catch(() => null);
    if (previous?.status === "open" && previous.url) return previous.url;
  }

  const back = listing.launch_date ? `${SITE_URL}/tool/${listing.slug}` : `${SITE_URL}/submit/done`;
  const metadata = { submission_id: listing.id };
  const session = await stripe().checkout.sessions.create({
    mode: "payment",
    line_items: [
      process.env.STRIPE_PRICE_ID
        ? { price: process.env.STRIPE_PRICE_ID, quantity: 1 }
        : {
            quantity: 1,
            price_data: {
              currency: "usd",
              unit_amount: configuredCents(),
              product_data: {
                name: `${SITE_NAME} upgrade: ${listing.name}`,
                description: "One-time. Front of the line for review and daily launch, dofollow link, no backlink needed.",
              },
            },
          },
    ],
    client_reference_id: listing.id,
    metadata,
    payment_intent_data: { metadata },
    success_url: `${back}?payment=success`,
    cancel_url: `${back}?payment=cancelled`,
  });
  if (!session.url) throw new Error("Stripe returned no Checkout URL.");

  const { error } = await db()
    .from("submissions")
    .update({ stripe_session_id: session.id })
    .eq("id", listing.id);
  if (error) console.error("Could not store the Checkout session id", error);
  return session.url;
}
