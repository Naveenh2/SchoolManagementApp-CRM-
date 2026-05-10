"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function getAvatars() {
  return await prisma.avatar.findMany({
    where: { isActive: true },
    orderBy: { priceXP: "asc" },
  });
}

export async function getUserAvatars(userId: number) {
  return await prisma.avatarPurchase.findMany({
    where: { student_id: userId },
    include: { avatar: true },
  });
}

export async function buyAvatar(userId: number, avatarId: string) {
  return await prisma.$transaction(async (tx) => {
    const avatar = await tx.avatar.findUnique({ where: { id: avatarId } });
    if (!avatar) throw new Error("Avatar not found");

    const alreadyOwned = await tx.avatarPurchase.findUnique({
      where: {
        student_id_avatar_id: {
          student_id: userId,
          avatar_id: avatarId,
        },
      },
    });
    if (alreadyOwned) throw new Error("Already purchased");

    const state = await tx.studentGamificationState.findUnique({
      where: { student_id: userId },
    });
    if (!state || state.total_xp < avatar.priceXP) throw new Error("Not enough XP");

    await tx.studentGamificationState.update({
      where: { student_id: userId },
      data: { total_xp: { decrement: avatar.priceXP } },
    });

    await tx.avatarPurchase.create({
      data: { student_id: userId, avatar_id: avatarId },
    });

    revalidatePath("/student/shop");
    return { success: true };
  });
}

export async function selectAvatar(userId: number, avatarId: string | null) {
  if (avatarId) {
    const owned = await prisma.avatarPurchase.findUnique({
      where: {
        student_id_avatar_id: {
          student_id: userId,
          avatar_id: avatarId,
        },
      },
    });
    if (!owned) throw new Error("Avatar not owned");
  }

  await prisma.user.update({
    where: { id: userId },
    data: { avatar_id: avatarId },
  });

  revalidatePath("/student/shop");
  revalidatePath("/student");
  return { success: true };
}

export async function getStudentXp(userId: number) {
  const state = await prisma.studentGamificationState.findUnique({
    where: { student_id: userId },
  });
  return state?.total_xp ?? 0;
}
