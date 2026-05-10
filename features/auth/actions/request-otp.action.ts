"use server";

import { prisma } from "@/lib/prisma";
import { sendOtp } from "@/lib/auth/otp";
import { logger } from "@/lib/logger";

export type RequestOtpState = {
  error?: string;
  maskedMobile?: string;
  success?: boolean;
};

export async function requestOtpAction(
  prevState: RequestOtpState,
  formData: FormData,
): Promise<RequestOtpState> {
  const schoolKeyword = formData.get("schoolKeyword")?.toString().trim() ?? "";
  const loginId = formData.get("loginId")?.toString().trim() ?? "";

  if (!schoolKeyword || !loginId) {
    return { error: "School Keyword and Login ID are required." };
  }

  const user = await prisma.user.findFirst({
    where: {
      login_id: loginId,
      school: { keyword: schoolKeyword },
    },
    select: { id: true, mobile: true, is_active: true },
  });

  if (!user || !user.is_active) {
    // Generic message to prevent user enumeration
    return { error: "No active account found with those details." };
  }

  if (!user.mobile) {
    return {
      error:
        "No mobile number is registered with this account. Please contact your school administrator.",
    };
  }

  logger.info(`OTP requested for user ${user.id}`);

  const result = await sendOtp(user.mobile);

  if (!result.success) {
    return { error: result.error };
  }

  // Mask mobile: show only last 4 digits
  const masked = user.mobile.replace(/.(?=.{4})/g, "*");

  return { success: true, maskedMobile: masked };
}
