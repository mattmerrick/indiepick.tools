import type { MetadataRoute } from "next";
import { CATEGORIES, SITE_URL, categorySlug } from "@/lib/config";
import { db, isDbConfigured } from "@/lib/db";

export const dynamic = "force-dynamic";

const BATCH = 1000; // Supabase's default row cap per request
const MAX_URLS = 40_000; // the sitemap format allows 50,000

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/` },
    { url: `${SITE_URL}/submit` },
    ...CATEGORIES.map((category) => ({ url: `${SITE_URL}/?category=${categorySlug(category)}` })),
  ];
  if (!isDbConfigured()) return pages;

  for (let from = 0; from < MAX_URLS; from += BATCH) {
    const { data, error } = await db()
      .from("submissions")
      .select("slug, launch_date")
      .eq("status", "approved")
      .not("launch_date", "is", null)
      .order("launch_date", { ascending: false })
      .order("id")
      .range(from, from + BATCH - 1);
    if (error) throw new Error(error.message);
    pages.push(
      ...data.map((row) => ({ url: `${SITE_URL}/tool/${row.slug}`, lastModified: row.launch_date ?? undefined })),
    );
    if (data.length < BATCH) break;
  }
  return pages;
}
