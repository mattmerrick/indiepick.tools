"use client";

import { useSyncExternalStore } from "react";

/** One shared heartbeat for the page: who's here, the scores and the latest votes. */
export interface Live {
  online: number;
  votes: Record<string, number>;
  recent: { slug: string; name: string; ago: number }[];
}

const EVERY = 20_000;
const EMPTY: Live = { online: 0, votes: {}, recent: [] };

let live = EMPTY;
let timer: ReturnType<typeof setInterval> | undefined;
const listeners = new Set<() => void>();

const publish = (next: Live) => {
  live = next;
  listeners.forEach((listener) => listener());
};

async function pulse() {
  if (document.hidden) return; // nobody is looking
  try {
    const response = await fetch("/api/live", { method: "POST" });
    if (!response.ok) return;
    const next = (await response.json()) as Live;
    // A vote cast while this was in flight may not be in it yet. Scores only go up.
    for (const [slug, count] of Object.entries(next.votes)) {
      next.votes[slug] = Math.max(count, live.votes[slug] ?? 0);
    }
    publish(next);
  } catch {
    // Offline; the next one may work.
  }
}

function subscribe(listener: () => void) {
  if (!listeners.size) {
    pulse();
    timer = setInterval(pulse, EVERY);
    document.addEventListener("visibilitychange", pulse);
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size) return;
    clearInterval(timer);
    document.removeEventListener("visibilitychange", pulse);
  };
}

export const useLive = () =>
  useSyncExternalStore(
    subscribe,
    () => live,
    () => EMPTY,
  );

export function setVotes(slug: string, count: number) {
  publish({ ...live, votes: { ...live.votes, [slug]: Math.max(count, live.votes[slug] ?? 0) } });
}

/** Refreshes the latest votes right after one is cast. */
export const refreshLive = pulse;
