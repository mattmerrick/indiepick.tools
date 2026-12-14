import Link from "next/link";
import type { PublicListing } from "@/lib/types";
import { ListingIcon, PreviewImage } from "./remote-image";
import { UpvoteButton } from "./upvote-button";

export function FeaturedBadge() {
  return <span className="bg-gold rounded px-1.5 py-0.5 text-xs font-semibold">Featured</span>;
}

/** Stretches the title link over its card while leaving the upvote button clickable. */
const STRETCHED = "after:absolute after:inset-0 after:rounded-xl group-hover:underline underline-offset-4";

export function FeaturedCard({ listing }: { listing: PublicListing }) {
  return (
    <li className="group border-line hover:border-ink relative flex flex-col rounded-xl border transition-colors">
      <div className="bg-wash border-line grid aspect-[1.91] place-items-center overflow-hidden rounded-t-xl border-b">
        <PreviewImage src={listing.og_image_url} className="size-full object-cover">
          <ListingIcon src={listing.favicon_url} name={listing.name} className="size-16" />
        </PreviewImage>
      </div>
      <div className="flex flex-1 items-start gap-3 p-4">
        <div className="min-w-0 flex-1">
          <h3 className="text-lg leading-snug font-bold wrap-anywhere">
            <Link href={`/tool/${listing.slug}`} className={STRETCHED}>
              {listing.name}
            </Link>
          </h3>
          <p className="text-muted mt-0.5 leading-snug wrap-anywhere">{listing.tagline}</p>
          <p className="text-muted mt-3 flex items-center gap-2 text-sm">
            {listing.is_featured && <FeaturedBadge />}
            {listing.category}
          </p>
        </div>
        <UpvoteButton slug={listing.slug} name={listing.name} upvotes={listing.upvotes} open={false} />
      </div>
    </li>
  );
}

/** One of the day's contenders. The leader, or leaders on a tie, get the gold treatment. */
export function BattleCard({ listing, place }: { listing: PublicListing; place: number }) {
  const leading = place === 1 && listing.upvotes > 0;
  return (
    <li
      className={`group hover:border-ink relative flex items-center gap-3 rounded-xl border p-4 transition-colors sm:gap-4 ${
        leading ? "border-gold-deep bg-gold-wash" : "border-line"
      }`}
    >
      <span className="font-display w-6 shrink-0 text-center text-2xl font-extrabold tabular-nums">{place}</span>
      <ListingIcon src={listing.favicon_url} name={listing.name} />
      <div className="min-w-0 flex-1">
        <h3 className="leading-snug font-bold wrap-anywhere">
          <Link href={`/tool/${listing.slug}`} className={STRETCHED}>
            {listing.name}
          </Link>
        </h3>
        <p className="text-muted line-clamp-2 leading-snug wrap-anywhere">{listing.tagline}</p>
        <p className="text-muted mt-1 text-sm">
          {leading && <strong className="text-ink">In the lead. </strong>}
          {listing.category}
        </p>
      </div>
      <UpvoteButton slug={listing.slug} name={listing.name} upvotes={listing.upvotes} open />
    </li>
  );
}

export function OpenSpot({ number }: { number: number }) {
  return (
    <li className="border-field hover:border-ink relative flex min-h-24 items-center gap-3 rounded-xl border border-dashed p-4 transition-colors sm:gap-4">
      <span className="font-display text-muted w-6 shrink-0 text-center text-2xl font-extrabold tabular-nums">
        {number}
      </span>
      <p>
        Open spot.{" "}
        <Link
          href="/submit"
          className="font-semibold underline underline-offset-4 after:absolute after:inset-0 after:rounded-xl"
        >
          Submit your tool
        </Link>
      </p>
    </li>
  );
}

/** The most upvoted tool of the last finished battle. */
export function LastWinner({ listing }: { listing: PublicListing }) {
  return (
    <div className="group bg-ink relative flex items-center gap-4 rounded-xl p-5 text-white">
      <ListingIcon src={listing.favicon_url} name={listing.name} />
      <div className="min-w-0 flex-1">
        <p className="text-gold text-sm font-semibold">Last winner</p>
        <h2 className="text-lg leading-snug font-bold wrap-anywhere">
          <Link href={`/tool/${listing.slug}`} className={STRETCHED}>
            {listing.name}
          </Link>
        </h2>
        <p className="leading-snug wrap-anywhere">{listing.tagline}</p>
      </div>
      <p className="shrink-0 text-center text-sm tabular-nums">
        <span className="font-display text-gold block text-2xl font-extrabold">{listing.upvotes}</span>
        {listing.upvotes === 1 ? "vote" : "votes"}
      </p>
    </div>
  );
}

export function LaunchRow({ listing, open }: { listing: PublicListing; open: boolean }) {
  return (
    <li className="group relative flex items-center gap-3 py-4 sm:gap-4">
      <ListingIcon src={listing.favicon_url} name={listing.name} />
      <div className="min-w-0 flex-1">
        <h3 className="flex flex-wrap items-center gap-x-2 leading-snug font-bold wrap-anywhere">
          <Link href={`/tool/${listing.slug}`} className={STRETCHED}>
            {listing.name}
          </Link>
          {listing.is_featured && <FeaturedBadge />}
        </h3>
        <p className="text-muted leading-snug wrap-anywhere">
          {listing.tagline}
          <span className="mt-1 block text-sm sm:hidden">{listing.category}</span>
        </p>
      </div>
      <p className="text-muted hidden w-28 shrink-0 text-sm sm:block">{listing.category}</p>
      <UpvoteButton slug={listing.slug} name={listing.name} upvotes={listing.upvotes} open={open} />
    </li>
  );
}
