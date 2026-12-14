import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-2xl pt-16">
      <h1 className="text-4xl font-extrabold tracking-tight">We don&apos;t have that page</h1>
      <p className="text-muted mt-3 mb-8 text-lg">
        The listing may have been removed, or it&apos;s still waiting for review.
      </p>
      <Link href="/" className="btn btn-primary">
        See today&apos;s battle
      </Link>
    </div>
  );
}
