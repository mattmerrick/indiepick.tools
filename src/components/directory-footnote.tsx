/** Backlinks / badges for launch directories that list eight.tools. Server-rendered for crawlers. */

type FeaturedItem = {
  href: string;
  label: string;
  rel?: string;
  title?: string;
  /** Badge image; omit for a text link. */
  img?: { src: string; alt: string; width: number; height?: number };
  dataAttrs?: Record<string, string>;
};

const FEATURED: FeaturedItem[] = [
  {
    href: "https://saaslineup.com/product/eight-tools?ref=badge",
    label: "SaaSLineup",
    rel: "dofollow",
    img: {
      src: "https://saaslineup.com/badge/eight-tools.svg",
      alt: "Featured on SaaSLineup",
      width: 160,
      height: 44,
    },
  },
  {
    href: "https://fazier.com",
    label: "Fazier",
    rel: "noopener noreferrer",
    img: {
      src: "https://fazier.com/api/v1/public/badges/launch_badges.svg?badge_type=launched&theme=light",
      alt: "Fazier badge",
      width: 120,
      height: 40,
    },
  },
  {
    href: "https://startupfa.me/s/eighttools?utm_source=eight.tools",
    label: "Startup Fame",
    rel: "noopener noreferrer",
    img: {
      src: "https://startupfa.me/badge?t=classic&theme=default",
      alt: "eight.tools - Featured on Startup Fame",
      width: 171,
      height: 54,
    },
  },
  {
    href: "https://findly.tools/eight-tools?utm_source=eight-tools&utm_medium=badge",
    label: "Findly.tools",
    rel: "noopener noreferrer",
    img: {
      src: "https://findly.tools/badges/findly-tools-badge-light.svg",
      alt: "Featured on Findly.tools",
      width: 175,
      height: 55,
    },
  },
  {
    href: "https://neeed.directory/products/eight-tools?utm_source=eight-tools",
    label: "neeed.directory",
    rel: "noopener",
    img: {
      src: "https://neeed.directory/badges/neeed-badge-light.svg",
      alt: "Featured on neeed.directory",
      width: 139,
      height: 44,
    },
  },
  {
    href: "https://smollaunch.com",
    label: "Smol Launch",
    rel: "noopener",
    img: {
      src: "https://smollaunch.com/badges/featured.svg",
      alt: "eight.tools — Featured on Smol Launch",
      width: 250,
      height: 60,
    },
  },
  {
    href: "https://www.scrolllaunch.com/products/eight-tools?ref=badge",
    label: "ScrollLaunch",
    rel: "noopener",
    img: {
      src: "https://www.scrolllaunch.com/api/badge/eight-tools",
      alt: "Featured on ScrollLaunch",
      width: 220,
      height: 48,
    },
  },
  {
    href: "https://tools.launchllama.co/products/eight-tools",
    label: "Launch Llama Tools",
    rel: "noopener noreferrer",
    img: {
      src: "https://tools.launchllama.co/featured-badge.png?v=2",
      alt: "Launch Llama Tools",
      width: 200,
      height: 52,
    },
  },
  {
    href: "https://launchpadly.co/startup/eighttools?ref=badge",
    label: "Launchpadly",
    rel: "noopener noreferrer",
    dataAttrs: {
      "data-launchpadly-badge": "eighttools",
      "data-launchpadly-badge-variant": "listed-on",
    },
    img: {
      src: "https://launchpadly.co/embed/badges/startup/eighttools.svg?variant=listed-on",
      alt: "Launchpadly Startup Directory",
      width: 260,
      height: 48,
    },
  },
  {
    href: "https://dailypings.com/p/eight-tools",
    label: "DailyPings",
    rel: "noopener",
    title: "Featured on DailyPings",
    img: {
      src: "https://dailypings.com/badge.svg",
      alt: "Featured on DailyPings",
      width: 179,
      height: 32,
    },
  },
  {
    href: "https://sumodir.com",
    label: "SumoDir",
    rel: "dofollow",
    img: { src: "https://sumodir.com/badge.png", alt: "Featured on SumoDir", width: 200, height: 54 },
  },
  {
    href: "https://saasbison.com",
    label: "SaaSBison",
    rel: "dofollow",
    img: { src: "https://saasbison.com/badge.png", alt: "Featured on SaaSBison", width: 200, height: 54 },
  },
  {
    href: "https://www.showmysites.com",
    label: "ShowMySites",
    rel: "noopener",
  },
  {
    href: "https://twelve.tools",
    label: "Twelve Tools",
    rel: "noopener noreferrer",
    img: {
      src: "https://twelve.tools/badge0-light.svg",
      alt: "Featured on Twelve Tools",
      width: 200,
      height: 54,
    },
  },
  {
    href: "https://get-seen.live/product/eight-tools",
    label: "get-seen.live",
    rel: "noopener noreferrer",
    img: {
      src: "https://get-seen.live/badge/eight-tools.svg",
      alt: "eight.tools on get-seen.live",
      width: 180,
      height: 52,
    },
  },
  {
    href: "https://aibeat.dev",
    label: "AIBeat",
    rel: "noopener noreferrer",
    img: {
      src: "https://aibeat.dev/badges/listed-on-aibeat.svg",
      alt: "Listed on AIBeat",
      width: 180,
      height: 48,
    },
  },
  {
    href: "https://postlaunchkit.com",
    label: "PostLaunchKit",
    rel: "noopener noreferrer",
  },
  {
    href: "https://promoteindex.com/p/eight-tools",
    label: "PromoteIndex",
    rel: "noopener noreferrer",
  },
  {
    href: "https://develif.com/s/eighttools",
    label: "DevElif",
    rel: "noopener noreferrer",
  },
  {
    href: "https://launchsignal.ai",
    label: "LaunchSignal",
    rel: "noopener noreferrer",
  },
];

export function DirectoryFootnote() {
  return (
    <div className="featured-on border-line mt-8 w-full border-t pt-8">
      <p className="text-muted mb-5 text-xs font-medium tracking-wide uppercase">Featured on</p>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] items-center gap-x-4 gap-y-5 sm:grid-cols-[repeat(auto-fill,minmax(10.5rem,1fr))]">
        {FEATURED.map((item) => (
          <li key={item.href} className="flex justify-center sm:justify-start">
            <a
              href={item.href}
              target="_blank"
              rel={item.rel ?? "noopener noreferrer"}
              title={item.title ?? item.label}
              className="border-line/60 hover:border-line inline-flex max-w-full items-center justify-center rounded-lg border border-transparent px-1 py-1 transition-[opacity,border-color] hover:opacity-90"
              {...item.dataAttrs}
            >
              {item.img ? (
                <img
                  src={item.img.src}
                  alt={item.img.alt}
                  width={item.img.width}
                  height={item.img.height}
                  loading="lazy"
                  decoding="async"
                  className="h-auto max-h-[3rem] w-auto max-w-full object-contain"
                />
              ) : (
                <span className="text-muted hover:text-ink px-2 text-center text-sm font-medium underline underline-offset-4">
                  {item.label}
                </span>
              )}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}