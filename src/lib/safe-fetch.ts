import "server-only";
import { lookup as dnsLookup } from "node:dns";
import type { LookupFunction } from "node:net";
import ipaddr from "ipaddr.js";
import { Agent, fetch } from "undici";
import { parsePublicUrl } from "./validate";

/**
 * Fetches a page a stranger gave us without letting them reach private
 * addresses. The check runs inside the socket's own DNS lookup, so the address
 * that was checked is the address connected to (no DNS-rebinding gap), and it
 * runs again for every redirect.
 */

const MAX_BYTES = 2 * 1024 * 1024;
const MAX_REDIRECTS = 4;

export class FetchPageError extends Error {}

export const isPublicAddress = (address: string) => {
  try {
    return ipaddr.process(address).range() === "unicast";
  } catch {
    return false;
  }
};

const publicOnlyLookup: LookupFunction = (hostname, options, callback) => {
  dnsLookup(hostname, { ...options, all: true }, (error, addresses) => {
    if (error) return callback(error, "", 4);
    const safe = addresses.filter((a) => isPublicAddress(a.address));
    if (!safe.length) {
      return callback(new FetchPageError("That address is not publicly reachable."), "", 4);
    }
    if (options.all) return callback(null, safe);
    callback(null, safe[0].address, safe[0].family);
  });
};

const agent = new Agent({
  connect: { lookup: publicOnlyLookup, timeout: 5000 },
  keepAliveTimeout: 1000,
});

export async function fetchPage(
  start: string,
  timeoutMs = 7000,
): Promise<{ html: string; finalUrl: string }> {
  // One deadline covers DNS, every redirect and the body.
  const signal = AbortSignal.timeout(timeoutMs);
  let url = parsePublicUrl(start);

  try {
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      // parsePublicUrl also rejects IP literals, which skip the DNS lookup.
      if (!url) throw new FetchPageError("The page redirects to a URL we can't check.");
      const response = await fetch(url, {
        dispatcher: agent,
        redirect: "manual",
        signal,
        headers: {
          "user-agent": "IndiePickBot/1.0 (+https://indiepick.tools/llms.txt)",
          accept: "text/html,application/xhtml+xml",
        },
      });

      const location = response.headers.get("location");
      if (response.status >= 300 && response.status < 400 && location) {
        await response.body?.cancel();
        url = parsePublicUrl(new URL(location, url).href);
        continue;
      }
      if (!response.ok) {
        await response.body?.cancel();
        throw new FetchPageError(`The page returned HTTP ${response.status}.`);
      }
      const type = response.headers.get("content-type") ?? "text/html";
      if (!/html|xml/i.test(type)) {
        await response.body?.cancel();
        throw new FetchPageError("The page is not HTML.");
      }

      const chunks: Uint8Array[] = [];
      let size = 0;
      if (response.body) {
        for await (const chunk of response.body) {
          chunks.push(chunk);
          size += chunk.byteLength;
          if (size >= MAX_BYTES) break; // breaking also cancels the stream
        }
      }
      return { html: Buffer.concat(chunks).toString("utf8"), finalUrl: url.href };
    }
    throw new FetchPageError("The page redirects too many times.");
  } catch (error) {
    if (error instanceof FetchPageError) throw error;
    const cause = error instanceof Error ? error.cause : undefined;
    if (cause instanceof FetchPageError) throw cause;
    if (signal.aborted) throw new FetchPageError("The page took too long to respond.");
    throw new FetchPageError("We couldn't reach the page.");
  }
}
