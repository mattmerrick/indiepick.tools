import "server-only";
import { randomUUID } from "node:crypto";
import { db } from "./db";
import type { Logo } from "./validate";

const BUCKET = "logos";

/** Saves an uploaded logo and returns its public address. */
export async function saveLogo(logo: Logo): Promise<string> {
  const path = `${randomUUID()}.${logo.type.split("/")[1]}`;
  const bucket = db().storage.from(BUCKET);
  const { error } = await bucket.upload(path, logo.bytes, { contentType: logo.type, cacheControl: "31536000" });
  if (error) throw new Error(`Logo upload: ${error.message}`);
  return bucket.getPublicUrl(path).data.publicUrl;
}

/** A leftover file is harmless, so a failure is only logged. */
export async function deleteLogo(url: string | null) {
  const path = url?.split(`/${BUCKET}/`)[1];
  if (!path) return;
  const { error } = await db().storage.from(BUCKET).remove([path]);
  if (error) console.error("Could not delete a logo", error);
}
