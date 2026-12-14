import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Unsubscribe", robots: { index: false }, referrer: "no-referrer" };

export default async function UnsubscribePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; done?: string }>;
}) {
  const { token, done } = await searchParams;
  return (
    <div className="mx-auto max-w-sm pt-16">
      {done || !token ? (
        <>
          <h1 className="text-3xl font-extrabold tracking-tight">
            {done ? "You're unsubscribed" : "That link is incomplete"}
          </h1>
          <p className="text-muted mt-3 mb-6">
            {done ? "We won't send you the weekly email again." : "Use the unsubscribe link in the email itself."}
          </p>
          <Link href="/" className="btn btn-quiet">
            Go to the homepage
          </Link>
        </>
      ) : (
        // A button, because mail scanners open links.
        <form method="post" action={`/api/unsubscribe?token=${encodeURIComponent(token)}`}>
          <h1 className="text-3xl font-extrabold tracking-tight">Stop the weekly email?</h1>
          <p className="text-muted mt-3 mb-6">Your account and listings stay as they are.</p>
          <button className="btn btn-primary">Unsubscribe</button>
        </form>
      )}
    </div>
  );
}
