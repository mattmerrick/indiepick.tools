import type { Metadata } from "next";
import Link from "next/link";
import { confirm } from "@/app/account/actions";

export const metadata: Metadata = { title: "Sign in", robots: { index: false }, referrer: "no-referrer" };

type Search = Promise<{ token_hash?: string; type?: string; weekly?: string; error?: string }>;

/**
 * The link in the email lands here. Signing in takes a click, because mail
 * scanners open links and would otherwise use up the one-time token.
 */
export default async function ConfirmPage({ searchParams }: { searchParams: Search }) {
  const { token_hash, type, weekly, error } = await searchParams;

  if (error || !token_hash || !type) {
    return (
      <div className="mx-auto max-w-sm pt-16">
        <h1 className="text-3xl font-extrabold tracking-tight">That link has expired</h1>
        <p className="text-muted mt-3 mb-6">Each link works once and only for a short time.</p>
        <Link href="/login" className="btn btn-primary">
          Get a new link
        </Link>
      </div>
    );
  }

  return (
    <form action={confirm} className="mx-auto max-w-sm pt-16">
      <h1 className="text-3xl font-extrabold tracking-tight">Sign in to eight.tools</h1>
      <p className="text-muted mt-3 mb-6">
        {weekly ? "This also confirms your weekly email. You can stop it at any time." : "One click and you're in."}
      </p>
      <input type="hidden" name="token_hash" value={token_hash} />
      <input type="hidden" name="type" value={type} />
      {weekly && <input type="hidden" name="weekly" value="1" />}
      <button className="btn btn-primary w-full">Sign in</button>
    </form>
  );
}
