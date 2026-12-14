import ipaddr from "ipaddr.js";

/**
 * The part of an address that belongs to one customer. A home or server with
 * IPv6 gets a whole /64, trillions of addresses, so those count as one.
 */
export function networkOf(ip: string): string {
  if (!ipaddr.isValid(ip)) return "unknown";
  const address = ipaddr.process(ip); // also unwraps ::ffff:1.2.3.4
  if (address.kind() === "ipv4") return address.toString();
  return `${(address as ipaddr.IPv6).parts
    .slice(0, 4)
    .map((part) => part.toString(16))
    .join(":")}::/64`;
}

/** Crawlers and scripts that say what they are. The ones that lie are Turnstile's job. */
export const looksAutomated = (userAgent: string | null) =>
  !userAgent ||
  /bot|crawl|spider|headless|phantom|selenium|puppeteer|playwright|curl|wget|python|axios|node|java\/|go-http/i.test(
    userAgent,
  );
