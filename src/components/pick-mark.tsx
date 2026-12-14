/** The logo: a guitar pick. */
export function PickMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        fill="currentColor"
        d="M12 22.5c-1.5 0-3-1.5-4.700-4C4.600 14.600 2 10 2 6.600 2 3 6.500 1.500 12 1.500S22 3 22 6.600c0 3.400-2.600 8-5.300 11.900-1.700 2.500-3.200 4-4.700 4Z"
      />
    </svg>
  );
}
