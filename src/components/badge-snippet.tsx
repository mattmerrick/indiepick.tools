"use client";

import { useState } from "react";
import { BADGE_HTML } from "@/lib/config";

export function BadgeSnippet() {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(BADGE_HTML);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard is blocked; the code is selectable.
    }
  }

  return (
    <div className="border-line overflow-hidden rounded-lg border">
      <div className="bg-wash border-line flex items-center justify-between gap-3 border-b p-3">
        <img src="/badge.svg" alt="Preview of the eight.tools badge" width={180} height={48} />
        <button type="button" onClick={copy} className="btn btn-quiet min-h-10 px-4 text-sm">
          <span aria-live="polite">{copied ? "Copied" : "Copy HTML"}</span>
        </button>
      </div>
      <pre className="p-3 text-sm wrap-anywhere whitespace-pre-wrap select-all">
        <code>{BADGE_HTML}</code>
      </pre>
    </div>
  );
}
