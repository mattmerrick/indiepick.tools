"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { endAdminSession, isAdmin, isAdminConfigured, passwordMatches, startAdminSession } from "@/lib/admin-session";
import { db, isDbConfigured } from "@/lib/db";
import { dofollowAfterCheck } from "@/lib/dofollow";
import { inspectSite } from "@/lib/inspect";
import { fillDailyLaunch } from "@/lib/listings";
import { deleteLogo } from "@/lib/logo";
import { clientIpHash, withinRateLimit } from "@/lib/rate-limit";
import type { Submission } from "@/lib/types";

export async function login(_previous: string, form: FormData): Promise<string> {
  if (!isAdminConfigured()) return "ADMIN_PASSWORD isn't set on the server.";
  if (!isDbConfigured()) return "Supabase isn't configured on the server.";
  const allowed = await withinRateLimit(`login:${clientIpHash(await headers())}`, 10, 900);
  if (!allowed) return "Too many attempts. Wait 15 minutes.";
  if (!passwordMatches(String(form.get("password") ?? ""))) return "That password isn't right.";
  await startAdminSession();
  redirect("/admin");
}

export async function logout() {
  await endAdminSession();
  redirect("/admin");
}

export type ModerationOp =
  | "approve"
  | "reject"
  | "toggle_dofollow"
  | "toggle_featured"
  | "recheck_backlink"
  | "delete";

/** Checks the backlink now and updates a free listing's dofollow link to match. */
async function checkBacklink(row: Submission, approving: boolean) {
  const inspection = await inspectSite(row.url, row.backlink_url);
  const dofollow = dofollowAfterCheck(row, inspection.backlink_verified, approving);
  if (dofollow !== null) {
    const { error } = await db()
      .from("submissions")
      .update({ is_dofollow: dofollow })
      .eq("id", row.id)
      .eq("is_paid", false); // a payment may have landed during the check
    if (error) throw new Error(error.message);
  }
  return inspection;
}

/** Returns an error message, or null when it worked. */
export async function moderate(id: string, op: ModerationOp): Promise<string | null> {
  // Server actions are public endpoints, so check the session here too.
  if (!(await isAdmin())) return "Your session expired. Sign in again.";

  const { data, error: loadError } = await db().from("submissions").select("*").eq("id", id).maybeSingle();
  if (loadError) return loadError.message;
  const row = data as Submission | null;
  if (!row) return "This listing no longer exists.";

  const table = db().from("submissions");
  let error: { code?: string; message: string } | null;
  switch (op) {
    case "approve":
      ({ error } = await table
        // Keep the place in line if a listing is re-approved.
        .update({
          ...(row.is_paid ? {} : await checkBacklink(row, true)),
          status: "approved",
          approved_at: row.approved_at ?? new Date().toISOString(),
        })
        .eq("id", id));
      break;
    case "reject":
      ({ error } = await table.update({ status: "rejected" }).eq("id", id));
      break;
    case "toggle_dofollow":
      ({ error } = await table.update({ is_dofollow: !row.is_dofollow }).eq("id", id));
      break;
    case "toggle_featured":
      ({ error } = await table.update({ is_featured: !row.is_featured }).eq("id", id));
      break;
    case "recheck_backlink":
      ({ error } = await table.update(await checkBacklink(row, false)).eq("id", id));
      break;
    case "delete":
      ({ error } = await table.delete().eq("id", id));
      if (!error) await deleteLogo(row.logo_url);
      break;
    default:
      return "Unknown action.";
  }

  if (error?.code === "23505") return "Another live or pending listing already uses this domain.";
  if (error) return error.message;
  if (op === "approve") await fillDailyLaunch(); // live right away if today has room
  revalidatePath("/admin");
  return null;
}
