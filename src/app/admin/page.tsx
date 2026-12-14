import type { Metadata } from "next";
import Link from "next/link";
import { ListingIcon } from "@/components/remote-image";
import { isAdmin } from "@/lib/admin-session";
import { db } from "@/lib/db";
import type { Status, Submission } from "@/lib/types";
import { logout } from "./actions";
import { LoginForm } from "./login-form";
import { RowActions } from "./row-actions";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };
// Without this, a build that has no ADMIN_PASSWORD would freeze the login form as static HTML.
export const dynamic = "force-dynamic";
export const maxDuration = 30; // re-checking a backlink fetches the listed site

const TABS: Status[] = ["pending", "approved", "rejected"];
const PAGE_SIZE = 50;

async function count(status: Status) {
  const { count, error } = await db()
    .from("submissions")
    .select("id", { count: "exact", head: true })
    .eq("status", status);
  if (error) throw new Error(error.message);
  return count ?? 0;
}

async function load(status: Status, page: number) {
  let request = db().from("submissions").select("*").eq("status", status);
  request =
    status === "pending"
      ? request.order("priority", { ascending: false }).order("created_at") // paid first, then oldest
      : status === "approved"
        ? request // waiting in line first, in launch order
            .order("launch_date", { ascending: false, nullsFirst: true })
            .order("priority", { ascending: false })
            .order("approved_at")
        : request.order("updated_at", { ascending: false });
  const from = (page - 1) * PAGE_SIZE;
  const { data, error } = await request.order("id").range(from, from + PAGE_SIZE - 1);
  if (error) throw new Error(error.message);
  return data as Submission[];
}

type Search = Promise<Record<string, string | string[] | undefined>>;

export default async function AdminPage({ searchParams }: { searchParams: Search }) {
  if (!(await isAdmin())) return <LoginForm />;

  const params = await searchParams;
  const tab = TABS.find((t) => t === params.tab) ?? "pending";
  const page = Math.max(1, Math.trunc(Number(params.page)) || 1);
  const [counts, rows] = await Promise.all([Promise.all(TABS.map(count)), load(tab, page)]);
  const total = counts[TABS.indexOf(tab)];

  return (
    <div className="pt-10">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-extrabold tracking-tight">Listings</h1>
        <form action={logout}>
          <button className="btn btn-quiet min-h-10 px-4 text-sm">Sign out</button>
        </form>
      </div>

      <nav aria-label="Status" className="border-line mt-6 flex gap-6 border-b">
        {TABS.map((t, i) => (
          <Link
            key={t}
            href={`/admin?tab=${t}`}
            aria-current={t === tab ? "page" : undefined}
            className="text-muted aria-[current]:border-ink aria-[current]:text-ink -mb-px border-b-2 border-transparent py-3 font-semibold capitalize"
          >
            {t} <span className="font-normal tabular-nums">{counts[i]}</span>
          </Link>
        ))}
      </nav>

      {rows.length === 0 ? (
        <p className="text-muted py-10">Nothing here.</p>
      ) : (
        <ul className="divide-line divide-y">
          {rows.map((row) => (
            <Row key={row.id} row={row} />
          ))}
        </ul>
      )}

      {total > PAGE_SIZE && (
        <nav aria-label="Pages" className="mt-6 flex items-center gap-4">
          {page > 1 && (
            <Link href={`/admin?tab=${tab}&page=${page - 1}`} className="btn btn-quiet">
              Previous
            </Link>
          )}
          {page * PAGE_SIZE < total && (
            <Link href={`/admin?tab=${tab}&page=${page + 1}`} className="btn btn-quiet">
              Next
            </Link>
          )}
        </nav>
      )}
    </div>
  );
}

const dateTime = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });
const when = (value: string | null) => (value ? `${dateTime.format(new Date(value))} UTC` : "never");

function Row({ row }: { row: Submission }) {
  const payment = row.is_paid ? "Paid" : row.tier === "paid" ? "Chose paid, not paid yet" : "Free";
  return (
    <li className="py-6">
      <div className="flex gap-4">
        <ListingIcon src={row.logo_url ?? row.favicon_url} name={row.name} />
        <div className="min-w-0 flex-1">
          <h2 className="flex flex-wrap items-center gap-2 text-lg leading-snug font-bold wrap-anywhere">
            {row.status === "approved" && row.launch_date ? (
              <Link href={`/tool/${row.slug}`} className="underline underline-offset-4">
                {row.name}
              </Link>
            ) : (
              row.name
            )}
            {row.priority && (
              <span className="bg-brand-wash text-brand-deep rounded px-1.5 py-0.5 font-sans text-xs font-semibold">Paid Priority</span>
            )}
          </h2>
          <p className="wrap-anywhere">{row.tagline}</p>
          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm wrap-anywhere">
            <Item label="URL">
              <a href={row.url} target="_blank" rel="nofollow noopener noreferrer" className="underline underline-offset-4">
                {row.url}
              </a>
            </Item>
            <Item label="Category">{row.category}</Item>
            <Item label="Email">
              <a href={`mailto:${encodeURIComponent(row.contact_email)}`} className="underline underline-offset-4">
                {row.contact_email}
              </a>
            </Item>
            <Item label="Payment">
              <span className={row.is_paid ? "text-good font-semibold" : undefined}>{payment}</span>
              {row.paid_at && `, ${when(row.paid_at)}`}
            </Item>
            <Item label="Backlink">
              {row.backlink_verified ? (
                <span className="text-good font-semibold">Verified</span>
              ) : (
                <span>
                  <span className="text-bad font-semibold">Not verified.</span> {row.backlink_note}
                </span>
              )}{" "}
              <span className="text-muted">
                Checked {when(row.backlink_checked_at)}
                {row.backlink_url !== row.url && ` at ${row.backlink_url}`}
              </span>
            </Item>
            {row.status === "approved" && (
              <Item label="Launch">{row.launch_date ?? "In line for the next free spot"}</Item>
            )}
            <Item label="Submitted">{when(row.created_at)}</Item>
          </dl>
          <details className="mt-3 text-sm">
            <summary className="font-semibold">Description</summary>
            <p className="mt-2 max-w-[65ch] wrap-anywhere whitespace-pre-line">{row.description}</p>
          </details>
          <RowActions
            id={row.id}
            name={row.name}
            status={row.status}
            isDofollow={row.is_dofollow}
            isFeatured={row.is_featured}
          />
        </div>
      </div>
    </li>
  );
}

function Item({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <>
      <dt className="text-muted">{label}</dt>
      <dd>{children}</dd>
    </>
  );
}
