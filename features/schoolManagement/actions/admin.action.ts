"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { logger } from "@/lib/logger";
import { Role } from "@prisma/client";
import { hashPassword } from "@/lib/password";
import { assertSchoolManagementAccess } from "@/features/schoolManagement/actions/auth-guard";

const MIN_RANDOM = 10000000;
const MAX_RANDOM = 99999999;

function generateRandom8DigitNumber(): number {
  return Math.floor(Math.random() * (MAX_RANDOM - MIN_RANDOM + 1)) + MIN_RANDOM;
}

export type CreateAdminResult = {
  success: boolean;
  error: string;
  userName: string;
  password: string;
  id: number;
  loginId: string;
};

export async function createAdmin(
  schoolId: number,
  _prevState: CreateAdminResult,
  formData: FormData,
): Promise<CreateAdminResult> {
  try {
    const guard = await assertSchoolManagementAccess();
    if (!guard.ok) {
      return {
        success: false,
        error: guard.error,
        userName: "",
        password: "",
        id: 0,
        loginId: "",
      };
    }

    const userName = (formData.get("user_name") as string)?.trim();

    if (!userName) {
      return { success: false, error: "Name is required.", userName: "", password: "", id: 0, loginId: "" };
    }

    return await prisma.$transaction(async (tx) => {
      const existingAdmin = await tx.user.findFirst({
        where: { school_id: schoolId, role: Role.admin },
      });

      if (existingAdmin) {
        return {
          success: false,
          error: "An admin already exists for this school.",
          userName: "",
          password: "",
          id: 0,
          loginId: "",
        };
      }

      const password = generateRandom8DigitNumber().toString();
      const passwordHash = await hashPassword(password);

      const school = await tx.school.update({
        where: { id: schoolId },
        data: {
          user_counter: { increment: 1 },
        },
        select: {
          user_counter: true,
          keyword: true,
        },
      });

      const loginId = `${school.user_counter.toString().padStart(5, "0")}`.toLowerCase();

      const user = await tx.user.create({
        data: {
          name: userName,
          email: userName,
          password_hash: passwordHash,
          school_id: schoolId,
          role: Role.admin,
          login_id: loginId,
        },
        select: {
          id: true,
        },
      });

      return {
        success: true,
        error: "",
        userName: userName,
        password,
        id: user.id,
        loginId: loginId,
      };
    });
  } catch (error) {
    logger.error(`Failed to create admin: ${error}`);
    return {
      success: false,
      error: "Failed to create admin. Please try again.",
      userName: "",
      password: "",
      id: 0,
      loginId: "",
    };
  }
}

export async function deleteAdmin(
  userId: number,
  schoolId: number,
): Promise<{ success: boolean; error?: string }> {
  try {
    const guard = await assertSchoolManagementAccess();
    if (!guard.ok) {
      return { success: false, error: guard.error };
    }

    await prisma.user.delete({
      where: { id: userId },
    });

    revalidatePath(`/superadmin/schoolManagement/${schoolId}`);
    return { success: true };
  } catch (error) {
    logger.error(`Failed to delete admin: ${error}`);
    return { success: false, error: "Failed to delete admin." };
  }
}

export async function updateAdmin(
  userId: number,
  schoolId: number,
  userName: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    const guard = await assertSchoolManagementAccess();
    if (!guard.ok) {
      return { success: false, error: guard.error };
    }

    if (!userName.trim()) {
      return { success: false, error: "Name is required." };
    }

    await prisma.user.update({
      where: { id: userId },
      data: { name: userName.trim() },
    });

    revalidatePath(`/superadmin/schoolManagement/${schoolId}`);
    return { success: true };
  } catch (error) {
    logger.error(`Failed to update admin: ${error}`);
    return { success: false, error: "Failed to update admin." };
  }
}
