/** Small backlinks / badges for launch directories that list eight.tools. Server-rendered so crawlers see them. */

const FEATURED = [
  {
    href: "https://twelve.tools",
    label: "Twelve Tools",
    badge: {
      src: "https://twelve.tools/badge0-light.svg",
      alt: "Featured on Twelve Tools",
      width: 200,
      height: 54,
    },
  },
  {
    href: "https://get-seen.live/product/eight-tools",
    label: "get-seen.live",
    badge: {
      src: "https://get-seen.live/badge/eight-tools.svg",
      alt: "eight.tools on get-seen.live",
      width: 180,
      height: 52,
    },
  },
  {
    href: "https://aibeat.dev",
    label: "AIBeat",
    badge: {
      src: "https://aibeat.dev/badges/listed-on-aibeat.svg",
      alt: "Listed on AIBeat",
      width: 180,
      height: 48,
    },
  },
  {
    href: "https://postlaunchkit.com",
    label: "PostLaunchKit",
  },
  {
    href: "https://promoteindex.com/p/eight-tools",
    label: "PromoteIndex",
  },
  {
    href: "https://develif.com/s/eighttools",
    label: "DevElif",
  },
  {
    href: "https://launchsignal.ai",
    label: "LaunchSignal",
  },
] as const;

export function DirectoryFootnote() {
  return (
    <div className="border-line mt-6 w-full border-t pt-6">
      <p className="text-muted mb-3 text-xs font-medium tracking-wide uppercase">Featured on</p>
      <ul className="flex flex-wrap items-center gap-x-6 gap-y-4">
        {FEATURED.map((item) => (
          <li key={item.href}>
            <a
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:opacity-80"
              aria-label={item.label}
            >
              {"badge" in item && item.badge ? (
                <img
                  src={item.badge.src}
                  alt={item.badge.alt}
                  width={item.badge.width}
                  height={item.badge.height}
                  loading="lazy"
                  className="h-auto max-h-12 w-auto"
                />
              ) : (
                <span className="text-muted hover:text-ink text-sm underline underline-offset-4">{item.label}</span>
              )}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}