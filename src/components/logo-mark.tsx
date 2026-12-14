/** The logo: a white 8 on a blue tile. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <rect width="24" height="24" rx="6" className="fill-brand" />
      <g fill="none" strokeWidth="2.6" className="stroke-white">
        <circle cx="12" cy="8.2" r="3.1" />
        <circle cx="12" cy="15.3" r="4" />
      </g>
    </svg>
  );
}
