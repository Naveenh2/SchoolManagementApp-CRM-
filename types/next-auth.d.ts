import type { Role } from "@prisma/client";

declare module "next-auth" {
  interface User {
    userId?: number;
    schoolId?: number;
    role?: Role;
    mustChangePassword?: boolean;
    twoFactorPending?: boolean;
  }

  interface Session {
    user: {
      id: string;
      name?: string | null;
      email?: string | null;
      image?: string | null;
      userId: number;
      schoolId: number;
      role: Role;
      mustChangePassword: boolean;
      /** True when the superadmin has passed password but not yet TOTP. */
      twoFactorPending: boolean;
    };
    error?: "RefreshAccessTokenError";
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    userId: number;
    schoolId: number;
    role: Role;
    mustChangePassword: boolean;
    /** True when the superadmin has passed password but not yet TOTP. */
    twoFactorPending?: boolean;
    accessTokenExpires?: number;
    error?: "RefreshAccessTokenError";
  }
}
