"use server";

import { revalidatePath } from "next/cache";
import { Role } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { logger } from "@/lib/logger";
import { hashPassword } from "@/lib/password";
import { createContentAdminFormSchema } from "@/schemas/content-admin.schema";

const MIN_RANDOM = 10000000;
const MAX_RANDOM = 99999999;

function generateRandom8DigitNumber(): number {
  return Math.floor(Math.random() * (MAX_RANDOM - MIN_RANDOM + 1)) + MIN_RANDOM;
}

export type CreateContentAdminResult = {
  success: boolean;
  error: string;
  userName: string;
  password: string;
  loginId: string;
  id: number;
};

const emptyResult = (): CreateContentAdminResult => ({
  success: false,
  error: "",
  userName: "",
  password: "",
  loginId: "",
  id: 0,
});

export async function createContentAdmin(
  _prevState: CreateContentAdminResult,
  formData: FormData,
): Promise<CreateContentAdminResult> {
  const session = await getAuthUser();
  if (!session || session.role !== Role.superadmin) {
    return { ...emptyResult(), error: "Unauthorized." };
  }

  const parsed = createContentAdminFormSchema.safeParse({
    name: formData.get("name"),
  });

  if (!parsed.success) {
    const first = parsed.error.flatten().fieldErrors;
    const msg = first.name?.[0] ?? "Invalid form data.";
    return { ...emptyResult(), error: msg };
  }

  const { name } = parsed.data;
  const schoolId = session.schoolId;

  try {
    return await prisma.$transaction(async (tx) => {
      const password = generateRandom8DigitNumber().toString();
      const passwordHash = await hashPassword(password);

      const school = await tx.school.update({
        where: { id: schoolId },
        data: { user_counter: { increment: 1 } },
        select: { user_counter: true },
      });

      const loginId = school.user_counter.toString().padStart(5, "0").toLowerCase();

      const user = await tx.user.create({
        data: {
          name,
          password_hash: passwordHash,
          school_id: schoolId,
          role: Role.content_admin,
          login_id: loginId,
        },
        select: { id: true },
      });

      revalidatePath("/superadmin/contentAdmins");
      revalidatePath("/superadmin");

      return {
        success: true,
        error: "",
        userName: name,
        password,
        loginId,
        id: user.id,
      };
    });
  } catch (error) {
    logger.error(`Failed to create content admin: ${error}`);
    return {
      ...emptyResult(),
      error: "Could not create content admin. Try again.",
    };
  }
}
