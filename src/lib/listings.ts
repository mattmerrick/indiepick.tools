import "server-only";
import { cache } from "react";
import { db } from "./db";
import { DAILY_SLOTS } from "./config";
import { PUBLIC_COLUMNS, type PublicListing } from "./types";

export const PAGE_SIZE = 30;

export const utcToday = () => new Date().toISOString().slice(0, 10);

/** Live listings: approved, and their launch day has come. */
const live = () =>
  db().from("submissions").select(PUBLIC_COLUMNS).eq("status", "approved").not("launch_date", "is", null);

/** Launches the next sites in line if today still has free slots. */
export async function fillDailyLaunch() {
  const { error } = await db().rpc("fill_daily_launch", { p_slots: DAILY_SLOTS });
  // The page still works without it, and the next visit tries again.
  if (error) console.error("Could not fill today's launch", error);
}

/** Today's launches, most upvoted first. */
export async function getTodaysLaunches(): Promise<PublicListing[]> {
  const { data, error } = await live()
    .eq("launch_date", utcToday())
    .order("upvotes", { ascending: false })
    .order("id")
    .limit(DAILY_SLOTS);
  if (error) throw new Error(error.message);
  return data as PublicListing[];
}

/** Listings an admin marked Featured, from earlier days. */
export async function getFeatured(): Promise<PublicListing[]> {
  const { data, error } = await live()
    .eq("is_featured", true)
    .lt("launch_date", utcToday())
    .order("launch_date", { ascending: false })
    .limit(3);
  if (error) throw new Error(error.message);
  return data as PublicListing[];
}

export async function getLaunches(opts: { category?: string | null; query?: string; page?: number; before?: string }) {
  const page = Math.max(1, opts.page ?? 1);
  let request = live();
  if (opts.before) request = request.lt("launch_date", opts.before);
  if (opts.category) request = request.eq("category", opts.category);
  // Each word has to match somewhere. Escape LIKE wildcards so they are literal.
  for (const word of (opts.query ?? "").toLowerCase().split(/\s+/).filter(Boolean).slice(0, 6)) {
    request = request.ilike("search_text", `%${word.replace(/[\\%_]/g, "\\$&")}%`);
  }
  const from = (page - 1) * PAGE_SIZE;
  const { data, error } = await request
    .order("launch_date", { ascending: false })
    .order("upvotes", { ascending: false })
    .order("id")
    .range(from, from + PAGE_SIZE); // one extra row tells us whether there is a next page
  if (error) throw new Error(error.message);
  const rows = data as PublicListing[];
  return { listings: rows.slice(0, PAGE_SIZE), hasMore: rows.length > PAGE_SIZE };
}

/** Cached per request, so generateMetadata and the page share one query. */
export const getApprovedListing = cache(async (slug: string): Promise<PublicListing | null> => {
  const { data, error } = await live().eq("slug", slug).maybeSingle();
  if (error) throw new Error(error.message);
  return data as PublicListing | null;
});

/** The most upvoted tool of the last finished day. Null until a day ends with votes. */
export async function getLastWinner(): Promise<PublicListing | null> {
  const { data, error } = await live()
    .lt("launch_date", utcToday())
    .gt("upvotes", 0)
    .order("launch_date", { ascending: false })
    .order("upvotes", { ascending: false })
    .order("id")
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data as PublicListing | null;
}

/** Where a tool stands among that day's launches. Equal votes share a place. */
export async function getStanding(listing: PublicListing): Promise<{ place: number; of: number }> {
  const { data, error } = await db()
    .from("submissions")
    .select("upvotes")
    .eq("status", "approved")
    .eq("launch_date", listing.launch_date!);
  if (error) throw new Error(error.message);
  return { place: 1 + data.filter((row) => row.upvotes > listing.upvotes).length, of: data.length };
}
