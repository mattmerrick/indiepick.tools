export type Status = "pending" | "approved" | "rejected";
export type Tier = "free" | "paid";

/** What public pages may read. Never add contact_email here. */
export const PUBLIC_COLUMNS =
  "id, slug, name, url, domain, tagline, description, category, status, is_paid, is_dofollow, is_featured, favicon_url, logo_url, og_image_url, upvotes, launch_date";

export interface PublicListing {
  id: string;
  slug: string;
  name: string;
  url: string;
  domain: string;
  tagline: string;
  description: string;
  category: string;
  status: Status;
  is_paid: boolean;
  is_dofollow: boolean;
  is_featured: boolean;
  favicon_url: string | null;
  /** An uploaded logo. Shown instead of the favicon. */
  logo_url: string | null;
  og_image_url: string | null;
  upvotes: number;
  launch_date: string | null;
}

export interface Submission extends PublicListing {
  approved_at: string | null;
  created_at: string;
  contact_email: string;
  tier: Tier;
  backlink_url: string;
  backlink_verified: boolean;
  backlink_checked_at: string | null;
  backlink_note: string | null;
  priority: boolean;
  stripe_session_id: string | null;
  stripe_payment_id: string | null;
  paid_at: string | null;
}
