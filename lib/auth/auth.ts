import { auth } from "@/auth";
import type { Role } from "@prisma/client";

export type AuthUser = {
  userId: number;
  schoolId: number;
  role: Role;
  mustChangePassword: boolean;
  /** True when the superadmin has passed password but not yet TOTP. Guards /verify-2fa routing. */
  twoFactorPending: boolean;
};

export async function getAuthUser(): Promise<AuthUser | null> {
  const session = await auth();
  if (!session?.user) return null;

  // If the background DB token refresh failed, treat the user as unauthenticated
  const customSession = session as (typeof session & { error?: "RefreshAccessTokenError" });
  if (customSession.error === "RefreshAccessTokenError") {
    return null;
  }

  const u = session.user as {
    userId?: number;
    schoolId?: number;
    role?: Role;
    mustChangePassword?: boolean;
    twoFactorPending?: boolean;
  };
  if (
    typeof u.userId !== "number" ||
    typeof u.schoolId !== "number" ||
    !u.role
  ) {
    return null;
  }

  return {
    userId: u.userId,
    schoolId: u.schoolId,
    role: u.role,
    mustChangePassword: Boolean(u.mustChangePassword),
    twoFactorPending: Boolean(u.twoFactorPending),
  };
}

/**
 * Returns the current auth user. Use on routes protected by middleware (proxy.ts).
 * Throws if no session — middleware should prevent this on protected routes.
 */
export async function getRequiredAuthUser(): Promise<AuthUser> {
  const user = await getAuthUser();
  if (!user) {
    throw new Error("Unauthorized: no session");
  }
  return user;
}
