"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { CATEGORIES, DAILY_SLOTS, LIMITS } from "@/lib/config";
import { BadgeSnippet } from "./badge-snippet";
import { LogoField } from "./logo-field";

type Result = {
  success: boolean;
  message: string;
  fields?: Record<string, string>;
  backlink_verified?: boolean;
  backlink_note?: string | null;
  checkout_url?: string | null;
  listing_url?: string | null;
};

const AUTOFILLED = ["name", "tagline", "description", "category"] as const;

export function SubmitForm({
  price,
  paidAvailable,
  accountsAvailable,
  accountEmail,
}: {
  price: string;
  paidAvailable: boolean;
  accountsAvailable: boolean;
  accountEmail: string | null;
}) {
  const form = useRef<HTMLFormElement>(null);
  const [tier, setTier] = useState<"free" | "paid">("free");
  const [taglineLength, setTaglineLength] = useState(0);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [linkSentTo, setLinkSentTo] = useState("");
  const [filling, setFilling] = useState(false);
  const [fillNote, setFillNote] = useState<{ ok: boolean; text: string } | null>(null);
  const lastFill = useRef<Record<string, string>>({});
  const lastUrl = useRef("");
  const [favicon, setFavicon] = useState<string | null>(null);
  const [logo, setLogo] = useState<string | null>(null);

  type Control = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
  const fieldNamed = (name: string) => form.current?.elements.namedItem(name) as Control | null;

  async function autofill() {
    if (filling) return;
    const url = fieldNamed("url")?.value.trim() ?? "";
    lastUrl.current = url;
    setFilling(true);
    setFillNote(null);
    try {
      const response = await fetch("/api/autofill", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = await response.json();
      if (data.success) {
        for (const name of AUTOFILLED) {
          const input = fieldNamed(name);
          // Keep anything the person typed themselves.
          if (!input || (input.value && input.value !== lastFill.current[name])) continue;
          input.value = data.listing[name];
          lastFill.current[name] = data.listing[name];
          if (name === "tagline") setTaglineLength(input.value.length);
        }
        setFavicon(data.logo_url);
        setFillNote({
          ok: true,
          text: "Filled in what we found on your site. Check it, and change anything that's off.",
        });
      } else {
        setFillNote({ ok: false, text: data.message });
      }
    } catch {
      setFillNote({ ok: false, text: "Autofill didn't work. Fill in the form yourself instead." });
    }
    setFilling(false);
  }

  /** Emails a sign-in link, so the listing shows up in an account. The submission is saved either way. */
  async function sendAccountLink(data: Record<string, FormDataEntryValue>) {
    const email = String(data.contact_email).trim().toLowerCase();
    if (!accountsAvailable || email === accountEmail) return;
    try {
      const response = await fetch("/api/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, weekly: data.weekly === "1" }),
        keepalive: true,
      });
      if (response.ok) setLinkSentTo(email);
    } catch {
      // They can still sign in later.
    }
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setResult(null);
    let next: Result;
    const data = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const response = await fetch("/api/submit", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...data, ...(logo && { logo }) }),
      });
      next = await response.json();
    } catch {
      next = { success: false, message: "We couldn't reach the server. Check your connection and try again." };
    }
    if (next.success) await sendAccountLink(data);
    if (next.checkout_url) {
      window.location.assign(next.checkout_url);
      return; // stay busy while the browser leaves
    }
    setResult(next);
    setBusy(false);
    if (next.success) window.scrollTo({ top: 0 });
    const firstInvalid = Object.keys(next.fields ?? {})[0];
    if (firstInvalid) form.current?.querySelector<HTMLElement>(`[name="${firstInvalid}"]`)?.focus();
  }

  if (result?.success) return <Done result={result} linkSentTo={linkSentTo} />;

  const errors = result?.fields ?? {};
  /** Props that tie a control to its hint and error. */
  const control = (name: string) => ({
    id: name,
    name,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": `${name}-note`,
    className: "field",
  });

  return (
    <form ref={form} onSubmit={submit} noValidate className="space-y-6">
      <Field name="url" label="Website URL" error={errors.url}>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            {...control("url")}
            type="url"
            inputMode="url"
            placeholder="https://"
            maxLength={LIMITS.url}
            required
            onBlur={(event) => {
              // Fill in as soon as there's an address, but only once for each one.
              const url = event.target.value.trim();
              if (url.includes(".") && url !== lastUrl.current) autofill();
            }}
            onKeyDown={(event) => {
              // Enter on an otherwise empty form means "go", not "submit".
              if (event.key !== "Enter" || fieldNamed("name")?.value) return;
              event.preventDefault();
              autofill();
            }}
          />
          <button type="button" onClick={autofill} disabled={filling} className="btn btn-quiet">
            {filling ? "Reading your site…" : "Autofill"}
          </button>
        </div>
      </Field>
      <p role="status" className={fillNote ? `-mt-4 text-sm ${fillNote.ok ? "text-good" : "text-bad"}` : "sr-only"}>
        {fillNote?.text}
      </p>
      <LogoField favicon={favicon} upload={logo} onUpload={setLogo} error={errors.logo} />
      <Field name="name" label="Name" error={errors.name}>
        <input {...control("name")} maxLength={LIMITS.name} required autoComplete="off" />
      </Field>
      <Field
        name="tagline"
        label="Tagline"
        hint={`One line on what it does. ${taglineLength}/${LIMITS.tagline}`}
        error={errors.tagline}
      >
        <input
          {...control("tagline")}
          maxLength={LIMITS.tagline}
          required
          autoComplete="off"
          onChange={(event) => setTaglineLength(event.target.value.length)}
        />
      </Field>
      <Field
        name="description"
        label="Description"
        hint="Who it's for and what makes it different. Plain text."
        error={errors.description}
      >
        <textarea {...control("description")} rows={6} maxLength={LIMITS.description} required />
      </Field>
      <div className="grid gap-6 sm:grid-cols-2">
        <Field name="category" label="Category" error={errors.category}>
          <select {...control("category")} required defaultValue="">
            <option value="" disabled>
              Choose one
            </option>
            {CATEGORIES.map((category) => (
              <option key={category}>{category}</option>
            ))}
          </select>
        </Field>
        <Field
          name="contact_email"
          label="Contact email"
          hint={
            accountsAvailable && !accountEmail
              ? "Never shown publicly. We'll send a sign-in link here, no password."
              : "Never shown publicly."
          }
          error={errors.contact_email}
        >
          <input
            {...control("contact_email")}
            type="email"
            autoComplete="email"
            maxLength={LIMITS.email}
            defaultValue={accountEmail ?? ""}
            required
          />
        </Field>
      </div>

      {accountsAvailable && !accountEmail && (
        <label className="flex cursor-pointer items-start gap-3">
          <input type="checkbox" name="weekly" value="1" className="accent-ink mt-1 size-4 shrink-0" />
          <span>Email me the week&apos;s best tools. Once a week, unsubscribe anytime.</span>
        </label>
      )}

      <fieldset>
        <legend className="mb-2 font-semibold">Listing type</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          <Tier value="free" current={tier} onSelect={setTier} title="Free" price="$0">
            Only {DAILY_SLOTS} tools launch a day, so you may wait in line. Link back to us and your listing gets a
            dofollow link. Without the backlink it&apos;s nofollow.
          </Tier>
          <Tier
            value="paid"
            current={tier}
            onSelect={setTier}
            title="Skip the line"
            price={`${price} one-time`}
            disabled={!paidAvailable}
          >
            {paidAvailable
              ? "Launch sooner. You go to the front of the line for review and for the daily battle, with no backlink needed."
              : "Not available right now. You can upgrade later from your listing's page."}
          </Tier>
        </div>
      </fieldset>

      {tier === "free" && (
        <section aria-labelledby="badge-heading" className="space-y-4">
          <div>
            <h2 id="badge-heading" className="font-sans font-semibold">
              Add this badge to your site
            </h2>
            <p className="text-muted mt-1 mb-3 text-sm">
              Any link to eight.tools in your page&apos;s HTML counts. We check for it when you submit.
            </p>
            <BadgeSnippet />
          </div>
          <Field
            name="backlink_url"
            label="Where is the badge? (optional)"
            hint="Only needed if it isn't on the URL above."
            error={errors.backlink_url}
          >
            <input
              {...control("backlink_url")}
              type="url"
              inputMode="url"
              placeholder="https://"
              maxLength={LIMITS.url}
            />
          </Field>
        </section>
      )}

      {result && !result.success && (
        <p role="alert" className="border-bad text-bad rounded-lg border px-4 py-3">
          {result.message}{" "}
          {result.listing_url && (
            <a href={result.listing_url} className="font-semibold underline underline-offset-4">
              See the listing
            </a>
          )}
        </p>
      )}

      <div>
        <button disabled={busy} className="btn btn-primary min-h-12 w-full text-lg sm:w-auto">
          {busy ? "Checking your site…" : tier === "paid" ? "Continue to payment" : "Submit for review"}
        </button>
        {tier === "paid" && (
          <p className="text-muted mt-3 text-sm">
            Every site is still reviewed before it goes live. Payment doesn&apos;t guarantee approval.
          </p>
        )}
      </div>
    </form>
  );
}

function Field({
  name,
  label,
  hint,
  error,
  children,
}: {
  name: string;
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={name} className="mb-1.5 block font-semibold">
        {label}
      </label>
      {children}
      <p id={`${name}-note`} className={`mt-1.5 text-sm empty:hidden ${error ? "text-bad" : "text-muted"}`}>
        {error ?? hint}
      </p>
    </div>
  );
}

function Tier({
  value,
  current,
  onSelect,
  title,
  price,
  disabled,
  children,
}: {
  value: "free" | "paid";
  current: string;
  onSelect: (value: "free" | "paid") => void;
  title: string;
  price: string;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="border-field has-checked:border-ink has-checked:bg-brand-wash has-focus-visible:outline-ink flex cursor-pointer gap-3 rounded-lg border p-4 has-checked:ring-1 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-disabled:cursor-not-allowed has-disabled:opacity-60">
      <input
        type="radio"
        name="tier"
        value={value}
        checked={current === value}
        onChange={() => onSelect(value)}
        disabled={disabled}
        className="accent-ink mt-1 size-4 shrink-0"
      />
      <span>
        <span className="flex flex-wrap gap-x-2 font-semibold">
          {title} <span className="text-muted font-normal">{price}</span>
        </span>
        <span className="text-muted mt-1 block text-sm">{children}</span>
      </span>
    </label>
  );
}

function Done({ result, linkSentTo }: { result: Result; linkSentTo: string }) {
  return (
    <div role="status" className="space-y-5">
      <h2 className="text-2xl font-bold tracking-tight">Your site is in the review queue</h2>
      {linkSentTo && (
        <p className="bg-brand-wash rounded-lg px-4 py-3">
          We sent a sign-in link to <strong className="wrap-anywhere">{linkSentTo}</strong>. Open it to follow your
          listing. No password needed.
        </p>
      )}
      {result.backlink_verified ? (
        <p>
          We found your link to eight.tools. Keep it up and your listing gets a dofollow link once it&apos;s approved.
        </p>
      ) : (
        <>
          <p>
            We couldn&apos;t confirm your backlink yet. {result.backlink_note} Add this badge and leave it there to get
            a dofollow link. We check again when we approve your site, so you don&apos;t need to resubmit.
          </p>
          <BadgeSnippet />
        </>
      )}
      <Link href="/" className="btn btn-quiet">
        See today&apos;s battle
      </Link>
    </div>
  );
}
