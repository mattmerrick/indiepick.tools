import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FeaturedBadge } from "@/components/listings";
import { OutboundLink } from "@/components/outbound-link";
import { ListingIcon, PreviewImage } from "@/components/remote-image";
import { UpgradeButton } from "@/components/upgrade-button";
import { UpvoteButton } from "@/components/upvote-button";
import { categorySlug } from "@/lib/config";
import { isDbConfigured } from "@/lib/db";
import { getApprovedListing, getStanding, utcToday } from "@/lib/listings";
import { getUpgradePrice, isStripeConfigured } from "@/lib/stripe";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ payment?: string }>;
};

async function load(params: Props["params"]) {
  const { slug } = await params;
  const listing = isDbConfigured() ? await getApprovedListing(slug) : null;
  if (!listing) notFound();
  return listing;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const listing = await load(params);
  const title = `${listing.name}: ${listing.tagline}`;
  const description = listing.description.replace(/\s+/g, " ").slice(0, 160);
  return {
    title,
    description,
    alternates: { canonical: `/tool/${listing.slug}` },
    openGraph: {
      title,
      description,
      url: `/tool/${listing.slug}`,
      images: [listing.og_image_url ?? "/opengraph-image.png"],
    },
  };
}

const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" });

export default async function ToolPage({ params, searchParams }: Props) {
  const listing = await load(params);
  const { payment } = await searchParams;
  const open = listing.launch_date === utcToday();
  const { place, of } = await getStanding(listing);

  return (
    <article className="mx-auto max-w-3xl pt-8">
      <Link href="/" className="text-muted hover:text-ink text-sm underline underline-offset-4">
        Today&apos;s battle
      </Link>

      {payment === "success" && !listing.is_paid && (
        <p role="status" className="bg-brand-wash mt-6 rounded-lg px-4 py-3">
          Thanks! Once Stripe confirms the payment, the upgrade shows up here. That usually takes less than a minute.
        </p>
      )}
      {payment === "success" && listing.is_paid && (
        <p role="status" className="bg-brand-wash mt-6 rounded-lg px-4 py-3">
          Payment received. This listing now has a dofollow link, and the backlink is optional.
        </p>
      )}

      <header className="mt-6 flex flex-col gap-5 sm:flex-row sm:items-start">
        <ListingIcon src={listing.logo_url ?? listing.favicon_url} name={listing.name} className="size-16" />
        <div className="min-w-0 flex-1">
          <h1 className="text-3xl leading-tight font-extrabold tracking-tight wrap-anywhere sm:text-4xl">
            {listing.name}
          </h1>
          <p className="text-muted mt-1 text-lg leading-snug wrap-anywhere">{listing.tagline}</p>
          <p className="text-muted mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            {listing.is_featured && <FeaturedBadge />}
            <Link
              href={`/?category=${categorySlug(listing.category)}`}
              className="hover:text-ink underline underline-offset-4"
            >
              {listing.category}
            </Link>
            {listing.launch_date && <span>Launched {dateFormat.format(new Date(listing.launch_date))}</span>}
          </p>
        </div>
      </header>

      <div className="mt-6 flex flex-wrap gap-3">
        <OutboundLink listing={listing} className="btn btn-primary">
          Visit {new URL(listing.url).hostname.replace(/^www\./, "")}
        </OutboundLink>
        <UpvoteButton slug={listing.slug} name={listing.name} upvotes={listing.upvotes} open={open} large />
      </div>
      {listing.upvotes > 0 && (
        <p className="mt-4 font-semibold">
          {open
            ? `Number ${place} of ${of} in today's battle. Voting closes at midnight UTC.`
            : place === 1
              ? "Won its day."
              : `Finished number ${place} of ${of} on its day.`}
        </p>
      )}

      <PreviewImage
        src={listing.og_image_url}
        className="border-line bg-wash mt-8 aspect-[1.91] w-full rounded-xl border object-cover"
      />

      <div className="mt-8 max-w-[65ch] text-lg leading-relaxed wrap-anywhere whitespace-pre-line">
        {listing.description}
      </div>

      {!listing.is_paid && isStripeConfigured() && (
        <aside className="border-line mt-12 border-t pt-4">
          <UpgradeButton slug={listing.slug} price={await getUpgradePrice()} hasDofollow={listing.is_dofollow} />
        </aside>
      )}
    </article>
  );
}
