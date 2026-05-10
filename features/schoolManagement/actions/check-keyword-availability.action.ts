"use server";

import { prisma } from "@/lib/prisma";

export async function checkKeywordAvailability(keyword: string, excludeId?: number) {
  if (!keyword || keyword.length < 3) return { exists: false };

  const school = await prisma.school.findFirst({
    where: {
      keyword,
      NOT: excludeId ? { id: excludeId } : undefined,
    },
    select: { id: true },
  });

  return { exists: !!school };
}
