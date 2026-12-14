"use client";

import { useState } from "react";

/** Remote images we don't control, so each one needs a fallback for when it fails to load. */
function useImageState() {
  const [failed, setFailed] = useState(false);
  return {
    failed,
    props: {
      onError: () => setFailed(true),
      // An image can fail before hydration, when onError isn't attached yet.
      ref: (img: HTMLImageElement | null) => {
        if (img?.complete && img.naturalWidth === 0) setFailed(true);
      },
      referrerPolicy: "no-referrer" as const,
      decoding: "async" as const,
    },
  };
}

export function ListingIcon({
  src,
  name,
  className = "size-12",
}: {
  src: string | null;
  name: string;
  className?: string;
}) {
  const { failed, props } = useImageState();
  const box = `${className} border-line shrink-0 overflow-hidden rounded-xl border bg-white`;
  if (!src || failed) {
    return (
      <span
        aria-hidden="true"
        className={`${box} bg-wash! text-ink font-display grid place-items-center text-lg font-bold`}
      >
        {[...name][0]?.toUpperCase()}
      </span>
    );
  }
  return <img {...props} alt="" src={src} className={`${box} object-contain p-1.5`} />;
}

export function PreviewImage({
  src,
  className,
  children,
}: {
  src: string | null;
  className: string;
  children?: React.ReactNode;
}) {
  const { failed, props } = useImageState();
  if (!src || failed) return children ?? null;
  return <img {...props} alt="" src={src} className={className} />;
}
