"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-2xl pt-16">
      <h1 className="text-4xl font-extrabold tracking-tight">This page didn&apos;t load</h1>
      <p className="text-muted mt-3 mb-8 text-lg">We couldn&apos;t reach our database. It&apos;s usually brief.</p>
      <button onClick={reset} className="btn btn-primary">
        Try again
      </button>
    </div>
  );
}
