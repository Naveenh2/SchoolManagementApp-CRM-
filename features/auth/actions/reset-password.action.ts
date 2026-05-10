"use server";

import { prisma } from "@/lib/prisma";

import { hashPassword } from "@/lib/password";
import { logger } from "@/lib/logger";
import jwt from "jsonwebtoken";
import { cookies } from "next/headers";

export type ResetPasswordState = {
  error?: string;
  success?: boolean;
};

export async function resetPasswordAction(
  prevState: ResetPasswordState,
  formData: FormData,
): Promise<ResetPasswordState> {
  const cookieStore = await cookies();
  const resetToken = cookieStore.get("resetToken")?.value;

  const newPassword = formData.get("newPassword")?.toString() ?? "";
  const confirmPassword = formData.get("confirmPassword")?.toString() ?? "";

  if (!resetToken) {
    return { error: "Reset session expired or invalid. Please request a new OTP." };
  }

  if (!newPassword || !confirmPassword) {
    return { error: "All fields are required." };
  }

  if (newPassword !== confirmPassword) {
    return { error: "Passwords do not match." };
  }

  if (newPassword.length < 8) {
    return { error: "Password must be at least 8 characters long." };
  }

  let decodedToken: any;
  const JWT_SECRET = process.env.JWT_SECRET;
  if (!JWT_SECRET) {
    logger.error("JWT_SECRET is not configured");
    return { error: "Server configuration error. Please try again." };
  }

  try {
    decodedToken = jwt.verify(resetToken, JWT_SECRET);
  } catch (err) {
    return { error: "Invalid or expired reset session. Please try forgot password again." };
  }

  const userId = decodedToken.userId;

  // Verify the user still exists and is active
  const user = await prisma.user.findFirst({
    where: {
      id: userId,
      is_active: true,
    },
    select: { id: true },
  });

  if (!user) {
    return { error: "User not found or inactive." };
  }

  logger.info(`Password reset via JWT token for user ${user.id}`);

  const hashedPassword = await hashPassword(newPassword);

  await prisma.user.update({
    where: { id: user.id },
    data: {
      password_hash: hashedPassword,
      must_change_password: false, // since they just set their own password
    },
  });

  // Clear the cookie now that password reset is successful
  cookieStore.delete("resetToken");

  return { success: true };
}
