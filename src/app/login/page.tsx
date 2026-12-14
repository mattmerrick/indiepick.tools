import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { EmailForm } from "@/components/email-form";
import { getAccount } from "@/lib/account";
import { isEmailConfigured } from "@/lib/email";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function LoginPage() {
  if (await getAccount()) redirect("/account");
  return (
    <div className="mx-auto max-w-md pt-16">
      <h1 className="text-3xl font-extrabold tracking-tight">Sign in</h1>
      <p className="text-muted mt-3 mb-6">
        Use the email you submitted your site with. We&apos;ll send you a link, so there&apos;s no password.
      </p>
      {isEmailConfigured() ? (
        <EmailForm weekly={false} label="Email me a link" />
      ) : (
        <p className="bg-wash rounded-lg px-4 py-3">Sign-in isn&apos;t available right now.</p>
      )}
    </div>
  );
}
