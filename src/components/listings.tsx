import Link from "next/link";
import type { PublicListing } from "@/lib/types";
import { ListingIcon, PreviewImage } from "./remote-image";
import { UpvoteButton } from "./upvote-button";

export function FeaturedBadge() {
  return <span className="bg-pick rounded px-1.5 py-0.5 text-xs font-semibold">Featured</span>;
}

/** Stretches the title link over its card while leaving the upvote button clickable. */
const STRETCHED = "after:absolute after:inset-0 after:rounded-xl group-hover:underline underline-offset-4";

export function PickCard({ listing }: { listing: PublicListing }) {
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
        <UpvoteButton slug={listing.slug} name={listing.name} upvotes={listing.upvotes} />
      </div>
    </li>
  );
}

export function LaunchRow({ listing, rank }: { listing: PublicListing; rank?: number }) {
  return (
    <li className="group relative flex items-center gap-3 py-4 sm:gap-4">
      {rank && <span className="font-display w-6 shrink-0 text-center text-lg font-bold tabular-nums">{rank}</span>}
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
      <UpvoteButton slug={listing.slug} name={listing.name} upvotes={listing.upvotes} />
    </li>
  );
}
