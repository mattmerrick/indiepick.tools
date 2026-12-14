"use client";

import { useState, useSyncExternalStore } from "react";

const KEY = "eight:voted";
const EVENT = "eight:voted-changed";

/** Totals from this visit. A listing can be on the page twice, and both buttons must agree. */
const totals = new Map<string, number>();

/** Remembers votes for display only. The server decides what counts. */
function readVotes(): string {
  try {
    return localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
}

function rememberVote(slug: string) {
  try {
    const votes = readVotes().split(",").filter(Boolean);
    if (!votes.includes(slug)) localStorage.setItem(KEY, [...votes, slug].join(","));
  } catch {
    // Storage is blocked; the server still has the vote.
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function UpvoteButton({
  slug,
  name,
  upvotes,
  open,
  large,
}: {
  slug: string;
  name: string;
  upvotes: number;
  /** Voting runs only on the launch day. Afterwards this shows the final count. */
  open: boolean;
  large?: boolean;
}) {
  const count = useSyncExternalStore(
    subscribe,
    () => Math.max(upvotes, totals.get(slug) ?? 0),
    () => upvotes,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const voted = useSyncExternalStore(subscribe, readVotes, () => "")
    .split(",")
    .includes(slug);

  async function vote() {
    if (voted || busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/upvote", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ slug }),
      });
      const result = await response.json();
      if (typeof result.upvotes === "number") totals.set(slug, result.upvotes);
      if (result.success) rememberVote(slug);
      else setError(result.message);
      window.dispatchEvent(new Event(EVENT));
    } catch {
      setError("Your vote didn't go through. Try again.");
    }
    setBusy(false);
  }

  if (!open) {
    return (
      <p className={`text-muted shrink-0 text-center text-sm tabular-nums ${large ? "self-center" : "w-13"}`}>
        <span className={large ? "text-ink font-semibold" : "text-ink block text-base font-semibold"}>{upvotes}</span>{" "}
        {upvotes === 1 ? "vote" : "votes"}
      </p>
    );
  }

  return (
    <div className="relative z-1 shrink-0">
      <button
        type="button"
        onClick={vote}
        aria-pressed={voted}
        aria-disabled={voted || busy}
        aria-label={`Vote for ${name}, ${count} ${count === 1 ? "vote" : "votes"}`}
        className={`flex items-center justify-center rounded-lg border font-semibold tabular-nums transition-colors ${
          large ? "min-h-11 gap-2 px-5" : "h-14 w-13 flex-col gap-0.5 text-sm"
        } ${voted ? "border-gold-deep bg-gold-wash" : "border-line hover:border-ink bg-white"}`}
      >
        <UpIcon filled={voted} />
        {large && <span>{voted ? "Voted" : "Vote"}</span>}
        <span>{count}</span>
      </button>
      <p
        role="status"
        className={
          error ? "bg-ink absolute top-full right-0 z-10 mt-2 w-52 rounded-lg px-3 py-2 text-sm text-white" : "sr-only"
        }
      >
        {error}
      </p>
    </div>
  );
}

function UpIcon({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4">
      <path
        d="M8 3.500 14 12H2Z"
        stroke="currentColor"
        strokeWidth="1.750"
        strokeLinejoin="round"
        className={filled ? "fill-gold" : "fill-none"}
      />
    </svg>
  );
}
