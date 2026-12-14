"use client";

import { usePathname } from "next/navigation";
import Script from "next/script";

/**
 * DataFast reports full URLs. Sign-in and unsubscribe links carry private
 * tokens in theirs, so those pages are left out, and so is the admin.
 */
const PRIVATE = /^\/(auth|unsubscribe|admin)(\/|$)/;

export function Analytics() {
  if (PRIVATE.test(usePathname())) return null;
  return (
    <Script
      id="datafast"
      src="https://datafa.st/js/script.js"
      data-website-id="dfid_mme8FNm8BiNBxnyW2geq7"
      data-domain="eight.tools"
    />
  );
}
