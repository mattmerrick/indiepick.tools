import "server-only";
import { extractMeta, hasBacklink } from "./html";
import { fetchPage } from "./safe-fetch";

/** Fetches a listing's pages once and returns the columns to store. */
export async function inspectSite(url: string, backlinkUrl: string) {
  const site = fetchPage(url);
  const backlinkPage = backlinkUrl === url ? site : fetchPage(backlinkUrl);
  const [siteResult, backlinkResult] = await Promise.allSettled([site, backlinkPage]);

  const meta =
    siteResult.status === "fulfilled"
      ? extractMeta(siteResult.value.html, siteResult.value.finalUrl)
      : null;

  let verified = false;
  let note: string | null = null;
  if (backlinkResult.status === "fulfilled") {
    verified = hasBacklink(backlinkResult.value.html, backlinkResult.value.finalUrl);
    if (!verified) note = "No link to indiepick.tools in the page's HTML.";
  } else {
    note = backlinkResult.reason instanceof Error ? backlinkResult.reason.message : "Check failed.";
  }

  return {
    // Omitted when the site was unreachable, so a re-check keeps the old images.
    ...(meta ?? {}),
    backlink_verified: verified,
    backlink_note: note,
    backlink_checked_at: new Date().toISOString(),
  };
}
