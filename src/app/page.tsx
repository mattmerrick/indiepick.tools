import type { Metadata } from "next";
import Link from "next/link";
import { EmailForm } from "@/components/email-form";
import { Countdown } from "@/components/countdown";
import { BattleCard, FeaturedCard, LastWinner, LaunchRow, OpenSpot } from "@/components/listings";
import { CATEGORIES, DAILY_SLOTS, categorySlug, parseCategory } from "@/lib/config";
import { isDbConfigured } from "@/lib/db";
import { isEmailConfigured } from "@/lib/email";
import { fillDailyLaunch, getFeatured, getLastWinner, getLaunches, getTodaysLaunches, utcToday } from "@/lib/listings";
import type { PublicListing } from "@/lib/types";

type Search = Promise<Record<string, string | string[] | undefined>>;

async function readFilters(searchParams: Search) {
  const params = await searchParams;
  const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
  return {
    category: parseCategory(one(params.category)),
    query: (one(params.q) ?? "").trim().slice(0, 100),
    page: Math.min(1000, Math.max(1, Math.trunc(Number(one(params.page))) || 1)),
  };
}

type Filters = Awaited<ReturnType<typeof readFilters>>;

function hrefFor({ category, query, page }: Partial<Filters>) {
  const params = new URLSearchParams();
  if (category) params.set("category", categorySlug(category));
  if (query) params.set("q", query);
  if (page && page > 1) params.set("page", String(page));
  return params.size ? `/?${params}` : "/";
}

export async function generateMetadata({ searchParams }: { searchParams: Search }): Promise<Metadata> {
  const filters = await readFilters(searchParams);
  return {
    ...(filters.category && { title: `Indie ${filters.category} launches` }),
    alternates: { canonical: hrefFor({ category: filters.category }) },
    ...(filters.query && { robots: { index: false } }),
  };
}

const dayFormat = new Intl.DateTimeFormat("en-US", {
  month: "long",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

function groupByDay(listings: PublicListing[]) {
  const today = dayFormat.format(new Date());
  const groups = new Map<string, PublicListing[]>();
  for (const listing of listings) {
    const day = dayFormat.format(new Date(listing.launch_date!));
    const label = day === today ? "Today" : day;
    groups.set(label, [...(groups.get(label) ?? []), listing]);
  }
  return [...groups];
}

export default async function Home({ searchParams }: { searchParams: Search }) {
  const filters = await readFilters(searchParams);
  const { category, query, page } = filters;
  const isFiltered = Boolean(category || query);

  const showToday = isDbConfigured() && !isFiltered && page === 1;

  if (isDbConfigured()) await fillDailyLaunch();
  const [today, winner, featured, launches] = isDbConfigured()
    ? await Promise.all([
        showToday ? getTodaysLaunches() : [],
        showToday ? getLastWinner() : null,
        showToday ? getFeatured() : [],
        // Unfiltered, today's launches have their own section.
        getLaunches({ ...filters, before: isFiltered ? undefined : utcToday() }),
      ])
    : [[], null, [], { listings: [], hasMore: false }];
  const showBoard = !isFiltered && page === 1;

  return (
    <>
      {showBoard && (
        <section className="bg-red pt-12 pb-10 text-white shadow-[0_0_0_100vmax_var(--color-red)] [clip-path:inset(0_-100vmax)] sm:pt-16">
          <h1 className="text-5xl leading-none font-extrabold tracking-tight sm:text-7xl">
            <span className="text-gold">{DAILY_SLOTS}</span> tools. <span className="text-gold">24</span> hours.{" "}
            <span className="whitespace-nowrap">
              <span className="text-gold">1</span> winner.
            </span>
          </h1>
          <div className="mt-8 flex flex-col items-start gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="max-w-md text-lg">
                {DAILY_SLOTS} new indie tools go head to head every day. You pick the winner, no login needed.
              </p>
              <p className="mt-4 font-semibold">
                Voting closes in <Countdown />
              </p>
            </div>
            <Link href="/submit" className="btn bg-gold text-ink hover:bg-gold-deep min-h-12 text-lg">
              Enter the battle
            </Link>
          </div>
        </section>
      )}

      {showToday && (
        <section aria-labelledby="today" className="pt-10">
          <h2 id="today" className="text-2xl font-bold tracking-tight">
            Today&apos;s battle
          </h2>
          <ol className="mt-5 grid gap-3 lg:grid-cols-2">
            {Array.from({ length: DAILY_SLOTS }, (_, i) =>
              today[i] ? (
                <BattleCard
                  key={today[i].id}
                  listing={today[i]}
                  place={1 + today.filter((other) => other.upvotes > today[i].upvotes).length}
                />
              ) : (
                <OpenSpot key={i} number={i + 1} />
              ),
            )}
          </ol>
        </section>
      )}

      {winner && (
        <div className="pt-8">
          <LastWinner listing={winner} />
        </div>
      )}

      {showToday && isEmailConfigured() && (
        <section aria-labelledby="weekly" className="border-line mt-10 rounded-xl border p-5 sm:p-6">
          <h2 id="weekly" className="text-xl font-bold tracking-tight">
            The week&apos;s best tools, by email
          </h2>
          <p className="text-muted mt-1 mb-4">The eight most upvoted, once a week. Unsubscribe anytime.</p>
          <div className="max-w-lg">
            <EmailForm weekly label="Subscribe" />
          </div>
        </section>
      )}

      {featured.length > 0 && (
        <section aria-labelledby="featured" className="pt-10">
          <h2 id="featured" className="text-2xl font-bold tracking-tight">
            Featured
          </h2>
          <ul className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((listing) => (
              <FeaturedCard key={listing.id} listing={listing} />
            ))}
          </ul>
        </section>
      )}

      <div className={`border-line border-y py-4 ${showBoard ? "mt-12" : "mt-8"}`}>
        <form action="/" role="search" className="flex gap-2">
          {category && <input type="hidden" name="category" value={categorySlug(category)} />}
          <input
            type="search"
            name="q"
            defaultValue={query}
            key={query}
            maxLength={100}
            placeholder="Search tools"
            aria-label="Search tools"
            className="field min-w-0 flex-1"
          />
          <button className="btn btn-quiet">Search</button>
        </form>
        <nav aria-label="Categories" className="-mx-4 mt-3 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
          <ul className="flex w-max gap-2 py-1 sm:w-auto sm:flex-wrap">
            {[null, ...CATEGORIES].map((item) => (
              <li key={item ?? "all"}>
                <Link
                  href={hrefFor({ category: item, query })}
                  scroll={false}
                  aria-current={item === category ? "page" : undefined}
                  className="border-line hover:border-ink aria-[current]:bg-ink aria-[current]:border-ink flex h-10 items-center rounded-full border px-4 text-sm font-medium whitespace-nowrap transition-colors aria-[current]:text-white"
                >
                  {item ?? "All"}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      {(!showToday || launches.listings.length > 0) && (
        <section aria-labelledby="launches" className="pt-10">
          <h2 id="launches" className="text-2xl font-bold tracking-tight wrap-anywhere">
            {query ? `Results for “${query}”` : "Past battles"}
            {category && ` in ${category}`}
          </h2>

          {launches.listings.length === 0 ? (
            <Empty filtered={isFiltered} page={page} />
          ) : (
            groupByDay(launches.listings).map(([day, listings]) => (
              <div key={day} className="mt-6">
                <p className="text-muted border-line border-b pb-2 text-sm font-medium">{day}</p>
                <ul className="divide-line divide-y">
                  {listings.map((listing) => (
                    <LaunchRow key={listing.id} listing={listing} open={listing.launch_date === utcToday()} />
                  ))}
                </ul>
              </div>
            ))
          )}

          {(page > 1 || launches.hasMore) && (
            <nav aria-label="Pages" className="mt-8 flex justify-between">
              {page > 1 ? (
                <Link href={hrefFor({ ...filters, page: page - 1 })} className="btn btn-quiet">
                  Newer
                </Link>
              ) : (
                <span />
              )}
              {launches.hasMore && (
                <Link href={hrefFor({ ...filters, page: page + 1 })} className="btn btn-quiet">
                  Older
                </Link>
              )}
            </nav>
          )}
        </section>
      )}
    </>
  );
}

function Empty({ filtered, page }: { filtered: boolean; page: number }) {
  if (!isDbConfigured()) {
    return (
      <p className="bg-wash mt-5 rounded-xl p-6">
        The database isn&apos;t connected yet. Set <code>SUPABASE_URL</code> and <code>SUPABASE_SERVICE_ROLE_KEY</code>,
        then restart. The README has the steps.
      </p>
    );
  }
  return (
    <div className="bg-wash mt-5 rounded-xl p-6">
      <p>
        {filtered
          ? "Nothing matches that yet. Try another word or category."
          : page > 1
            ? "That's everything."
            : "No battles yet. Yours could be the first tool in."}
      </p>
      <Link
        href={filtered || page > 1 ? "/" : "/submit"}
        className="mt-3 inline-block font-semibold underline underline-offset-4"
      >
        {filtered || page > 1 ? "Back to today's battle" : "Submit your tool"}
      </Link>
    </div>
  );
}
