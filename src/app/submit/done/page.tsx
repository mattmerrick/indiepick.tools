import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Submission saved", robots: { index: false } };

/** Where Stripe Checkout returns for listings that aren't live yet. */
export default async function DonePage({ searchParams }: { searchParams: Promise<{ payment?: string }> }) {
  const paid = (await searchParams).payment === "success";
  return (
    <div className="mx-auto max-w-2xl pt-12">
      <h1 className="text-4xl font-extrabold tracking-tight">
        {paid ? "Thanks, you're at the front of the line" : "Payment wasn't completed"}
      </h1>
      <p className="text-muted mt-3 mb-8 text-lg">
        {paid
          ? "Your site goes to the front of the line as soon as Stripe confirms the payment. Once it's approved, it takes the next free spot in the daily battle."
          : "Your submission is saved, but the upgrade isn't active. To pay, submit the same URL again with Skip the line selected and you'll go straight back to checkout."}
      </p>
      <Link href={paid ? "/" : "/submit"} className="btn btn-primary">
        {paid ? "See today's battle" : "Back to submit"}
      </Link>
    </div>
  );
}
