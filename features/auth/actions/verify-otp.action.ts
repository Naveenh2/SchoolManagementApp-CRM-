"use server";

import { prisma } from "@/lib/prisma";
import { verifyOtp } from "@/lib/auth/otp";
import { logger } from "@/lib/logger";
import jwt from "jsonwebtoken";
import { cookies } from "next/headers";

export type VerifyOtpState = {
  error?: string;
  success?: boolean;
  resetToken?: string;
};

/**
 * Verifies the OTP only. On success, generates a short-lived reset token
 * that the client passes to the password-reset action.
 */
export async function verifyOtpAction(
  prevState: VerifyOtpState,
  formData: FormData,
): Promise<VerifyOtpState> {
  const schoolKeyword = formData.get("schoolKeyword")?.toString().trim() ?? "";
  const loginId = formData.get("loginId")?.toString().trim() ?? "";
  const otp = formData.get("otp")?.toString().trim() ?? "";

  if (!schoolKeyword || !loginId || !otp) {
    return { error: "All fields are required." };
  }

  const user = await prisma.user.findFirst({
    where: {
      login_id: loginId,
      school: { keyword: schoolKeyword },
    },
    select: { id: true, mobile: true, is_active: true },
  });

  if (!user || !user.is_active || !user.mobile) {
    return { error: "Invalid session. Please start over." };
  }

  logger.info(`OTP verification attempt for user ${user.id}`);

  const result = await verifyOtp(user.mobile, otp);

  if (!result.success) {
    return { error: result.error };
  }

  // OTP verified — generate a one-time reset token (valid for 10 minutes)
  try {
    const JWT_SECRET = process.env.JWT_SECRET;
    if (!JWT_SECRET) {
      logger.error("JWT_SECRET is not configured");
      return { error: "Server configuration error. Please try again." };
    }

    const resetToken = jwt.sign(
      { userId: user.id, mobile: user.mobile },
      JWT_SECRET,
      { expiresIn: "10m" }
    );

    const cookieStore = await cookies();
    cookieStore.set("resetToken", resetToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 10 * 60, // 10 minutes in seconds
      path: "/",
    });

    logger.info(`OTP verified for user ${user.id}, JWT reset token cookie issued`);

    return { success: true };
  } catch (err: unknown) {
    logger.error(`JWT generation failed: ${err}`);
    return { error: "Failed to generate security token. Please try again." };
  }
}
