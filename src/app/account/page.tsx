import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ListingIcon } from "@/components/remote-image";
import { UpgradeButton } from "@/components/upgrade-button";
import { getAccount } from "@/lib/account";
import { db } from "@/lib/db";
import { getUpgradePrice, isStripeConfigured } from "@/lib/stripe";
import type { Submission } from "@/lib/types";
import { setWeekly, signOut } from "./actions";

export const metadata: Metadata = { title: "Your account", robots: { index: false } };
export const dynamic = "force-dynamic";

function statusText(row: Submission) {
  if (row.status === "rejected") return "Not accepted. You can fix it and submit again.";
  if (row.status === "pending") return "Waiting for review";
  return row.launch_date ? `Launched ${row.launch_date}` : "Approved, in line for the daily launch";
}

export default async function AccountPage() {
  const account = await getAccount();
  if (!account) redirect("/login");

  const [listings, profile, price] = await Promise.all([
    db().from("submissions").select("*").eq("contact_email", account.email).order("created_at", { ascending: false }),
    db().from("profiles").select("weekly_email").eq("id", account.id).maybeSingle(),
    getUpgradePrice(),
  ]);
  if (listings.error) throw new Error(listings.error.message);
  if (profile.error) throw new Error(profile.error.message);
  const rows = listings.data as Submission[];
  const weekly = profile.data?.weekly_email === true;

  return (
    <div className="mx-auto max-w-2xl pt-12">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-4xl font-extrabold tracking-tight">Your listings</h1>
          <p className="text-muted mt-2 wrap-anywhere">{account.email}</p>
        </div>
        <form action={signOut}>
          <button className="btn btn-quiet min-h-10 px-4 text-sm">Sign out</button>
        </form>
      </div>

      {rows.length === 0 ? (
        <p className="bg-wash mt-8 rounded-xl p-6">Nothing submitted with this email yet.</p>
      ) : (
        <ul className="divide-line border-line mt-8 divide-y border-y">
          {rows.map((row) => (
            <li key={row.id} className="flex gap-4 py-5">
              <ListingIcon src={row.logo_url ?? row.favicon_url} name={row.name} />
              <div className="min-w-0 flex-1">
                <h2 className="text-lg leading-snug font-bold wrap-anywhere">
                  {row.status === "approved" && row.launch_date ? (
                    <Link href={`/tool/${row.slug}`} className="underline underline-offset-4">
                      {row.name}
                    </Link>
                  ) : (
                    row.name
                  )}
                </h2>
                <p>{statusText(row)}</p>
                {row.status !== "rejected" && (
                  <p className="text-muted text-sm">
                    {row.launch_date && `${row.upvotes} ${row.upvotes === 1 ? "upvote" : "upvotes"}. `}
                    {row.is_paid
                      ? "Upgraded."
                      : row.backlink_verified
                        ? "Backlink verified."
                        : "We haven't found your backlink yet."}
                  </p>
                )}
                {!row.is_paid && row.status !== "rejected" && isStripeConfigured() && (
                  <UpgradeButton slug={row.slug} price={price} hasDofollow={row.is_dofollow} />
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <Link href="/submit" className="btn btn-primary mt-6">
        Submit a tool
      </Link>

      <section aria-labelledby="weekly" className="mt-12">
        <h2 id="weekly" className="text-2xl font-bold tracking-tight">
          Weekly email
        </h2>
        <p className="text-muted mt-1 mb-4">
          {weekly
            ? "You get the week's most upvoted tools by email."
            : "Get the week's most upvoted tools by email, once a week."}
        </p>
        <form action={setWeekly}>
          <input type="hidden" name="weekly" value={weekly ? "0" : "1"} />
          <button className="btn btn-quiet">{weekly ? "Stop the weekly email" : "Send me the weekly email"}</button>
        </form>
      </section>
    </div>
  );
}
