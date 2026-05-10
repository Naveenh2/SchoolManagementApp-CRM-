"use server";

import { prisma } from "@/lib/prisma";
import { sendOtp, verifyOtp } from "@/lib/auth/otp";
import { logger } from "@/lib/logger";
import { auth } from "@/auth";
import { cookies } from "next/headers";
import jwt from "jsonwebtoken";

export async function sendParentOtpAction(): Promise<{ success: boolean; error?: string }> {
  try {
    const session = await auth();
    if (!session?.user?.userId) {
      return { success: false, error: "Unauthorized. Please log in first." };
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.userId },
      select: { id: true, mobile: true, is_active: true },
    });

    if (!user || !user.is_active || !user.mobile) {
      return { success: false, error: "No mobile number found for your account." };
    }

    logger.info(`Sending Parent OTP to user ${user.id}`);
    const result = await sendOtp(user.mobile);
    
    if (!result.success) {
      return { success: false, error: result.error };
    }

    return { success: true };
  } catch (error) {
    logger.error(`Parent OTP send error: ${error}`);
    return { success: false, error: "An unexpected error occurred." };
  }
}

export async function verifyParentOtpAction(otp: string): Promise<{ success: boolean; error?: string }> {
  try {
    const session = await auth();
    if (!session?.user?.userId) {
      return { success: false, error: "Unauthorized. Please log in first." };
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.userId },
      select: { id: true, mobile: true, is_active: true },
    });

    if (!user || !user.is_active || !user.mobile) {
      return { success: false, error: "Invalid user state." };
    }

    const result = await verifyOtp(user.mobile, otp);

    if (!result.success) {
      return { success: false, error: result.error };
    }

    // Set secure JWT cookie for Parent Dashboard access (valid for 15 minutes)
    const JWT_SECRET = process.env.JWT_SECRET;
    if (!JWT_SECRET) {
      logger.error("JWT_SECRET is not configured");
      return { success: false, error: "Server configuration error. Please try again later." };
    }

    const accessToken = jwt.sign(
      { userId: user.id, access: "parent_dashboard" },
      JWT_SECRET,
      { expiresIn: "15m" }
    );

    const cookieStore = await cookies();
    cookieStore.set("parent_dashboard_access", accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 15 * 60, // 15 minutes
      path: "/",
    });

    logger.info(`Parent OTP verified for user ${user.id}. Access granted.`);

    return { success: true };
  } catch (error) {
    logger.error(`Parent OTP verify error: ${error}`);
    return { success: false, error: "An unexpected error occurred." };
  }
}

export async function checkParentDashboardAccessAction(): Promise<{ hasAccess: boolean }> {
  try {
    const session = await auth();
    if (!session?.user?.userId) {
      return { hasAccess: false };
    }

    const cookieStore = await cookies();
    const token = cookieStore.get("parent_dashboard_access")?.value;
    if (!token) {
      return { hasAccess: false };
    }

    const JWT_SECRET = process.env.JWT_SECRET;
    if (!JWT_SECRET) {
      logger.error("JWT_SECRET is not configured");
      return { hasAccess: false };
    }

    const decoded = jwt.verify(token, JWT_SECRET) as any;

    if (decoded && decoded.userId === session.user.userId && decoded.access === "parent_dashboard") {
      return { hasAccess: true };
    }

    return { hasAccess: false };
  } catch (error) {
    logger.warn(`Parent access check failed for user: ${error instanceof Error ? error.message : "Invalid token"}`);
    return { hasAccess: false };
  }
}
