"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { MAX_STREAK_FREEZES, STREAK_FREEZE_PRICE_XP } from "@/features/shop/shop.config";

export async function buyStreakFreezes(userId: number, quantity: number) {
  if (quantity < 1 || quantity > MAX_STREAK_FREEZES) {
    throw new Error("Invalid quantity");
  }

  return await prisma.$transaction(async (tx) => {
    const state = await tx.studentGamificationState.findUnique({
      where: { student_id: userId },
    });

    if (!state) throw new Error("Student gamification state not found");

    const totalCost = quantity * STREAK_FREEZE_PRICE_XP;
    if (state.total_xp < totalCost) throw new Error("Not enough XP");

    const currentFreezes = state.streak_freeze || 0;
    const newFreezeCount = Math.min(currentFreezes + quantity, MAX_STREAK_FREEZES);
    const actualQuantity = newFreezeCount - currentFreezes;

    if (actualQuantity <= 0) throw new Error("Cannot exceed maximum streak freezes");

    const actualCost = actualQuantity * STREAK_FREEZE_PRICE_XP;

    await tx.studentGamificationState.update({
      where: { student_id: userId },
      data: {
        total_xp: { decrement: actualCost },
        streak_freeze: newFreezeCount,
      },
    });

    revalidatePath("/student/shop");

    return {
      success: true,
      newFreezeCount,
      newXp: state.total_xp - actualCost,
      actualQuantity,
    };
  });
}

export async function getStudentStreakFreezes(userId: number) {
  const state = await prisma.studentGamificationState.findUnique({
    where: { student_id: userId },
    select: { streak_freeze: true },
  });

  return state?.streak_freeze || 0;
}
