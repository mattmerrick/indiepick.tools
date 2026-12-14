"use client";

import { useState } from "react";

export function UpgradeButton({ slug, price, hasDofollow }: { slug: string; price: string; hasDofollow: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function upgrade() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ slug }),
      });
      const result = await response.json();
      if (result.checkout_url) {
        window.location.assign(result.checkout_url);
        return; // stay busy while the browser leaves
      }
      setError(result.message);
    } catch {
      setError("We couldn't start checkout. Try again.");
    }
    setBusy(false);
  }

  return (
    <div>
      <button
        type="button"
        onClick={upgrade}
        disabled={busy}
        className="text-muted hover:text-ink py-2 text-left text-sm underline underline-offset-4"
      >
        {busy
          ? "Opening checkout…"
          : `Owner? Upgrade to remove the backlink requirement${hasDofollow ? "" : " & unlock a dofollow link"} (${price}, one-time)`}
      </button>
      {error && (
        <p role="alert" className="text-bad text-sm">
          {error}
        </p>
      )}
    </div>
  );
}
