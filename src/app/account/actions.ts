"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { confirmMagicLink, endSession, getAccount, startSession } from "@/lib/account";
import { db } from "@/lib/db";

export async function confirm(form: FormData) {
  const account = await confirmMagicLink(
    String(form.get("token_hash") ?? ""),
    String(form.get("type") ?? ""),
    form.get("weekly") === "1",
  );
  if (!account) redirect("/auth/confirm?error=expired");
  await startSession(account);
  redirect("/account");
}

export async function signOut() {
  await endSession();
  redirect("/");
}

export async function setWeekly(form: FormData) {
  const account = await getAccount();
  if (!account) redirect("/login");
  const { error } = await db()
    .from("profiles")
    .update({ weekly_email: form.get("weekly") === "1" })
    .eq("id", account.id);
  if (error) throw new Error(error.message);
  revalidatePath("/account");
}
