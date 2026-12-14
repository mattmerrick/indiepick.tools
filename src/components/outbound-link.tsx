/**
 * The only place that links out to a listed site, so the SEO rule lives in one
 * spot. is_dofollow is on for paid listings, and for free ones while their
 * backlink is verified.
 */
export const outboundRel = (isDofollow: boolean) =>
  isDofollow ? "noopener noreferrer" : "nofollow noopener noreferrer";

export function OutboundLink({
  listing,
  className,
  children,
}: {
  listing: { url: string; is_dofollow: boolean };
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <a href={listing.url} target="_blank" rel={outboundRel(listing.is_dofollow)} className={className}>
      {children}
    </a>
  );
}
