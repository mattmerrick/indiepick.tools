"use client";

import { useState } from "react";

/** Asks for an email address and sends a sign-in link, with or without the weekly email. */
export function EmailForm({ weekly, label }: { weekly: boolean; label: string }) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ success: boolean; message: string } | null>(null);

  async function send(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = new FormData(event.currentTarget).get("email");
    setBusy(true);
    setResult(null);
    try {
      const response = await fetch("/api/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, weekly }),
      });
      setResult(await response.json());
    } catch {
      setResult({ success: false, message: "We couldn't reach the server. Try again." });
    }
    setBusy(false);
  }

  if (result?.success) {
    return (
      <p role="status" className="bg-brand-wash rounded-lg px-4 py-3">
        {result.message} {weekly && "Open it to confirm your subscription."}
      </p>
    );
  }

  return (
    <form onSubmit={send} noValidate>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          aria-label="Email address"
          aria-invalid={result ? true : undefined}
          aria-describedby="email-form-error"
          className="field min-w-0 flex-1"
        />
        <button disabled={busy} className="btn btn-primary">
          {busy ? "Sending…" : label}
        </button>
      </div>
      <p id="email-form-error" role="alert" className="text-bad mt-1.5 text-sm empty:hidden">
        {result?.message}
      </p>
    </form>
  );
}
