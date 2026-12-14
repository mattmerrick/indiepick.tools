"use client";

import { useState, useTransition } from "react";
import type { Status } from "@/lib/types";
import { moderate, type ModerationOp } from "./actions";

const SMALL = "btn min-h-9 px-3 text-sm";

export function RowActions({
  id,
  name,
  status,
  isDofollow,
  isFeatured,
}: {
  id: string;
  name: string;
  status: Status;
  isDofollow: boolean;
  isFeatured: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [running, setRunning] = useState<ModerationOp | null>(null);
  const [error, setError] = useState<string | null>(null);

  function run(op: ModerationOp) {
    if (op === "delete" && !window.confirm(`Delete ${name} and its votes? This can't be undone.`)) return;
    setRunning(op);
    setError(null);
    startTransition(async () => {
      try {
        setError(await moderate(id, op));
      } catch {
        setError("That didn't go through. Try again.");
      }
    });
  }

  const button = (op: ModerationOp, label: string, style = "btn-quiet", pressed?: boolean) => (
    <button
      type="button"
      onClick={() => run(op)}
      disabled={pending}
      aria-pressed={pressed}
      className={`${SMALL} ${style}`}
    >
      {pending && running === op ? "Working…" : label}
    </button>
  );
  const toggle = (on: boolean) => (on ? "bg-gold-wash border border-gold-deep" : "btn-quiet");

  return (
    <div className="mt-4">
      <div className="flex flex-wrap gap-2">
        {status !== "approved" && button("approve", "Approve", "btn-primary")}
        {status !== "rejected" && button("reject", "Reject")}
        {button("toggle_dofollow", `Dofollow: ${isDofollow ? "on" : "off"}`, toggle(isDofollow), isDofollow)}
        {button("toggle_featured", `Featured: ${isFeatured ? "on" : "off"}`, toggle(isFeatured), isFeatured)}
        {button("recheck_backlink", "Re-check Backlink")}
        {button("delete", "Delete", "text-bad hover:bg-wash")}
      </div>
      {error && (
        <p role="alert" className="text-bad mt-2 text-sm">
          {error}
        </p>
      )}
    </div>
  );
}
