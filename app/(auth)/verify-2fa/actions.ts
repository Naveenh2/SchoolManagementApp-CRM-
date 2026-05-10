"use server";

import { signIn } from "@/auth";
import { getAuthUser } from "@/lib/auth/auth";

export type VerifyTotpResult =
  | { success: true }
  | { success: false; error: string };

/**
 * Verifies a TOTP code for the currently pending superadmin session.
 * On success, re-issues a full (non-pending) NextAuth session via signIn().
 */
export async function verifyTotpAction(token: string): Promise<VerifyTotpResult> {
  const session = await getAuthUser();

  if (!session) return { success: false, error: "Session expired. Please log in again." };
  if (session.role !== "superadmin") return { success: false, error: "Unauthorized." };
  if (!session.twoFactorPending) return { success: true }; // Already verified

  // Delegate actual TOTP verification to the NextAuth authorize() Mode 2 handler.
  // We pass userId + twoFactorCode as credentials; schoolKeyword/loginId/password are omitted.
  try {
    await signIn("credentials", {
      userId: String(session.userId),
      twoFactorCode: token.trim(),
      redirect: false,
    });
    return { success: true };
  } catch {
    return { success: false, error: "Invalid code. Please try again." };
  }
}
