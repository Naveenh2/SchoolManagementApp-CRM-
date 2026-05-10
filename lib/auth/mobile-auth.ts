import { NextRequest } from "next/server";
import jwt from "jsonwebtoken";
import type { Role } from "@prisma/client";
import { logger } from "@/lib/logger";

export type MobileAuthUser = {
  userId: number;
  schoolId: number;
  role: Role;
  mustChangePassword: boolean;
  twoFactorPending: boolean;
};

/**
 * Extract and verify JWT token from Authorization header for mobile API requests
 * @param request - Next.js request object
 * @returns MobileAuthUser if valid, null otherwise
 */
export async function getMobileAuthUser(
  request: NextRequest
): Promise<MobileAuthUser | null> {
  const authHeader = request.headers.get("authorization");
  
  if (!authHeader?.startsWith("Bearer ")) {
    return null;
  }

  const token = authHeader.substring(7); // Remove "Bearer " prefix
  
  try {
    const secret = process.env.AUTH_SECRET;
    if (!secret) {
      logger.error("[MOBILE AUTH] AUTH_SECRET not configured");
      return null;
    }

    const decoded = jwt.verify(token, secret) as {
      sub?: string;
      userId?: number;
      schoolId?: number;
      role?: Role;
      mustChangePassword?: boolean;
      twoFactorPending?: boolean;
    };

    // Validate required fields
    if (
      typeof decoded.userId !== "number" ||
      typeof decoded.schoolId !== "number" ||
      !decoded.role
    ) {
      logger.error({ decoded }, "[MOBILE AUTH] Invalid token payload");
      return null;
    }

    return {
      userId: decoded.userId,
      schoolId: decoded.schoolId,
      role: decoded.role,
      mustChangePassword: Boolean(decoded.mustChangePassword),
      twoFactorPending: Boolean(decoded.twoFactorPending),
    };
  } catch (error) {
    logger.error({ err: error }, "[MOBILE AUTH] Token verification failed");
    return null;
  }
}

/**
 * Gets auth user from either session (web) or Bearer token (mobile)
 * Falls back to mobile auth if session auth fails
 */
export async function getAuthUserUniversal(
  request: NextRequest
): Promise<MobileAuthUser | null> {
  // First try NextAuth session (for web)
  const { auth } = await import("@/auth");
  const session = await auth();
  
  if (session?.user) {
    const u = session.user as {
      userId?: number;
      schoolId?: number;
      role?: Role;
      mustChangePassword?: boolean;
      twoFactorPending?: boolean;
    };
    
    if (
      typeof u.userId === "number" &&
      typeof u.schoolId === "number" &&
      u.role
    ) {
      return {
        userId: u.userId,
        schoolId: u.schoolId,
        role: u.role,
        mustChangePassword: Boolean(u.mustChangePassword),
        twoFactorPending: Boolean(u.twoFactorPending),
      };
    }
  }

  // Fall back to mobile Bearer token auth
  return getMobileAuthUser(request);
}
