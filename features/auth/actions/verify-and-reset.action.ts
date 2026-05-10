"use server";

import { prisma } from "@/lib/prisma";
import { verifyOtp } from "@/lib/auth/otp";
import { hashPassword } from "@/lib/password";
import { logger } from "@/lib/logger";

export type VerifyAndResetState = {
  error?: string;
  tempPassword?: string;
  success?: boolean;
};

/** Generates a human-readable temporary password. */
function generateTempPassword(): string {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  let result = "tmp_";
  for (let i = 0; i < 8; i++) {
    result += chars[Math.floor(Math.random() * chars.length)];
  }
  return result;
}

export async function verifyAndResetAction(
  prevState: VerifyAndResetState,
  formData: FormData,
): Promise<VerifyAndResetState> {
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

  // OTP verified — generate and set a temporary password
  const tempPassword = generateTempPassword();
  const hashedPassword = await hashPassword(tempPassword);

  await prisma.user.update({
    where: { id: user.id },
    data: {
      password_hash: hashedPassword,
      must_change_password: true,
    },
  });

  logger.info(`Password reset via OTP for user ${user.id}`);

  return { success: true, tempPassword };
}
