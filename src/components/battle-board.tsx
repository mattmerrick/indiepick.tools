"use client";

import { useLayoutEffect, useRef, useState } from "react";
import type { PublicListing } from "@/lib/types";
import { BattleCard, OpenSpot } from "./listings";
import { useLive } from "./live-store";

function timeAgo(seconds: number) {
  if (seconds < 60) return "just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
  return `${Math.floor(seconds / 3600)} h ago`;
}

/** Slides cards to their new places when the order changes. */
function useSlide(order: string) {
  const list = useRef<HTMLOListElement>(null);
  const before = useRef(new Map<string, DOMRect>());
  useLayoutEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const after = new Map<string, DOMRect>();
    const origin = list.current!.getBoundingClientRect();
    for (const item of list.current!.querySelectorAll<HTMLElement>("[data-id]")) {
      const box = item.getBoundingClientRect();
      // Relative to the list, so scrolling between updates doesn't count as a move.
      const now = new DOMRect(box.x - origin.x, box.y - origin.y, box.width, box.height);
      const old = before.current.get(item.dataset.id!);
      after.set(item.dataset.id!, now);
      if (!still && old && (old.x !== now.x || old.y !== now.y) && old.width === now.width) {
        item.animate([{ transform: `translate(${old.x - now.x}px, ${old.y - now.y}px)` }, { transform: "none" }], {
          duration: 450,
          easing: "cubic-bezier(0.2, 0, 0, 1)",
        });
      }
    }
    before.current = after;
  }, [order]);
  return list;
}

export function BattleBoard({ listings, slots }: { listings: PublicListing[]; slots: number }) {
  const { votes, recent } = useLive();
  // While someone is pointing at the board, cards stay put so they can't hit the wrong vote button.
  const [held, setHeld] = useState<string[] | null>(null);

  const current = listings.map((listing) => ({
    ...listing,
    upvotes: Math.max(listing.upvotes, votes[listing.slug] ?? 0),
  }));
  const ranked = held
    ? current.toSorted((a, b) => held.indexOf(a.id) - held.indexOf(b.id))
    : current.toSorted((a, b) => b.upvotes - a.upvotes || (a.id < b.id ? -1 : 1));
  const ids = ranked.map((listing) => listing.id);
  const list = useSlide(ids.join());

  const scores = current.map((listing) => listing.upvotes).sort((a, b) => b - a);
  const newest = recent[0];

  return (
    <>
      <p aria-live="off" className="text-muted mt-1 min-h-6">
        {newest ? (
          <>
            Latest vote: <strong className="text-ink">{newest.name}</strong>, {timeAgo(newest.ago)}
          </>
        ) : (
          "No votes yet. The first one takes the lead."
        )}
      </p>
      <ol
        ref={list}
        onPointerEnter={() => setHeld(ids)}
        onPointerLeave={() => setHeld(null)}
        className="mt-5 grid gap-3 lg:grid-cols-2"
      >
        {ranked.map((listing, i) => (
          <BattleCard
            key={listing.id}
            listing={listing}
            // Ties share a place, but nobody is tied before the first vote.
            place={listing.upvotes ? 1 + scores.filter((score) => score > listing.upvotes).length : i + 1}
            best={scores[0]}
            second={scores[1] ?? 0}
          />
        ))}
        {Array.from({ length: slots - ranked.length }, (_, i) => (
          <OpenSpot key={i} number={ranked.length + i + 1} />
        ))}
      </ol>
    </>
  );
}
