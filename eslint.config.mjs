import next from "eslint-config-next/core-web-vitals";
import ts from "eslint-config-next/typescript";

const config = [
  ...next,
  ...ts,
  { ignores: [".next/**", "next-env.d.ts"] },
  // Listing icons and previews come from arbitrary third-party hosts, so
  // next/image (allow-listed hosts, metered optimisation) is not a fit.
  { rules: { "@next/next/no-img-element": "off" } },
];
export default config;
