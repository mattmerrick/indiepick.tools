import type { Metadata } from "next";
import { SubmitForm } from "@/components/submit-form";
import { getAccount } from "@/lib/account";
import { isEmailConfigured } from "@/lib/email";
import { getUpgradePrice, isStripeConfigured } from "@/lib/stripe";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Submit your tool",
  description: "Put your indie website, app or tool up against seven others for a day. Free, or skip the line once.",
  alternates: { canonical: "/submit" },
};

export default async function SubmitPage() {
  return (
    <div className="mx-auto max-w-2xl pt-12">
      <h1 className="text-4xl font-extrabold tracking-tight">Enter the battle</h1>
      <p className="text-muted mt-3 mb-10 text-lg">
        Eight tools a day, 24 hours, one winner. Paste your URL and we&apos;ll fill in the rest. Using an AI assistant? Point it at{" "}
        <a href="/llms.txt" className="text-ink underline underline-offset-4">
          llms.txt
        </a>{" "}
        and it can do this for you.
      </p>
      <SubmitForm
        price={await getUpgradePrice()}
        paidAvailable={isStripeConfigured()}
        accountsAvailable={isEmailConfigured()}
        accountEmail={(await getAccount())?.email ?? null}
      />
    </div>
  );
}
