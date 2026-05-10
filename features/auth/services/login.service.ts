import { verifyPassword } from "@/lib/password";
import { ZodError } from "zod";
import { prisma } from "@/lib/prisma";
import { loginSchema } from "@/schemas/login.schema";
import { logger } from "@/lib/logger";

import { headers } from "next/headers";
import { Role } from "@prisma/client";

export type LoginSuccess = {
  success: true;
  tokenPayload: {
    userId: number;
    schoolId: number;
    role: Role;
  };
  mustChangePassword: boolean;
  /** True when the superadmin still needs to pass the TOTP step. */
  twoFactorPending?: boolean;
};

export type LoginFailure = {
  success: false;
  error: string;
};

export type LoginResult = LoginSuccess | LoginFailure;

export async function loginService(input: unknown): Promise<LoginResult> {
  try {
    const data = loginSchema.parse(input);

   const user = await prisma.user.findFirst({
      where: {
        login_id: data.loginId,
        school: {
          keyword: data.schoolKeyword,
        },
      },
      include: {
        school: true,
      },
    });

    if (!user || !user.is_active) {
      logger.warn(
        `Invalid login attempt for ${data.loginId} at school ${data.schoolKeyword}`
      );
      return { success: false, error: "Invalid credentials" };
    }

    // Check school active
    if (!user.school ||  !user.school.is_active) {
      logger.warn(`Inactive/In school login attempt: ${user.school.keyword}`);

      return {
        success: false,
        error: "School account is inactive/invalid. Please contact the school administrator.",
      };
    }
    // Ensure that if the current domain is a custom domain belonging to a school,
    // the user can ONLY log into that specific school.
    const headersList = await headers();
    const hostHeader = headersList.get("x-forwarded-host") || headersList.get("host") || "";
    const currentDomain = hostHeader.split(":")[0];

    if (currentDomain) {
      const domainOwner = await prisma.school.findUnique({
        where: { custom_domain: currentDomain },
      });

      if (domainOwner && domainOwner.id !== user.school.id) {
        logger.warn(
          `Blocked login attempt for school ${user.school.keyword} from domain ${currentDomain} belonging to ${domainOwner.keyword}`
        );
        return { success: false, error: "You cannot access this school from this domain." };
      }
    }

    const match = await verifyPassword(data.password, user.password_hash);

    if (!match) {
      logger.warn(`Invalid password for user ${user.login_id}`);
      return { success: false, error: "Invalid credentials" };
    }

    // Superadmin with 2FA enabled → partial auth; TOTP step still required
    if (user.role === Role.superadmin && user.totp_enabled && process.env.NODE_ENV === "production") {
      return {
        success: true,
        tokenPayload: {
          userId: user.id,
          schoolId: user.school.id,
          role: user.role || 'unknown',
        },
        mustChangePassword: user.must_change_password,
        twoFactorPending: true,
      };
    }

    logger.info(`[LOGIN] Successful login for user ${user.login_id}, role: ${user.role || 'NULL'}, school: ${user.school.keyword}`);

    return {
      success: true,
      tokenPayload: {
        userId: user.id,
        schoolId: user.school.id,
        role: user.role || 'unknown',
      },
      mustChangePassword: user.must_change_password,
      twoFactorPending: false,
    };
  } catch (err) {
    if (err instanceof ZodError) {
      logger.error(`Login validation error: ${err.issues[0]?.message}`);

      return {
        success: false,
        error: err.issues[0]?.message ?? "Invalid input",
      };
    }

    logger.error(`Login service error: ${err instanceof Error ? err.message : String(err)}`);

    return { success: false, error: "Invalid credentials" };
  }
}
