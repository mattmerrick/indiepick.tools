import { llmsTxt } from "@/lib/api-docs";
import { getUpgradePrice } from "@/lib/stripe";

export const dynamic = "force-dynamic";

export async function GET() {
  return new Response(llmsTxt(await getUpgradePrice()), {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "public, max-age=0, s-maxage=3600",
    },
  });
}
