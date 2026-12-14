/**
 * Free listings earn a dofollow link by linking back. Returns the value to
 * store after a backlink check, or null to leave the link as it is.
 */
export function dofollowAfterCheck(
  before: { is_paid: boolean; backlink_verified: boolean },
  verifiedNow: boolean,
  approving: boolean,
): boolean | null {
  if (before.is_paid) return null; // paid for, with or without a backlink
  // On a re-check, act only on a change, so an admin's own choice survives.
  if (!approving && verifiedNow === before.backlink_verified) return null;
  return verifiedNow;
}
