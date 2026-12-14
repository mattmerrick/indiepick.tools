"use client";

import { useLive } from "./live-store";

export function LiveCount({ className = "" }: { className?: string }) {
  const { online } = useLive();
  if (!online) return null;
  return (
    <span className={`items-center gap-2 text-sm font-medium tabular-nums ${className}`}>
      <span aria-hidden="true" className="relative flex size-2">
        <span className="bg-good absolute size-full rounded-full opacity-60 motion-safe:animate-ping" />
        <span className="bg-good size-2 rounded-full" />
      </span>
      {online} {online === 1 ? "person" : "people"} here now
    </span>
  );
}
