"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath, revalidateTag } from "next/cache";
import { logger } from "@/lib/logger";
import { assertSchoolManagementAccess } from "@/features/schoolManagement/actions/auth-guard";

export async function updateSchoolClassSubjects(
  schoolId: number,
  classSubjectPairs: { class_id: number; subject_id: number }[],
) {
  try {
    const guard = await assertSchoolManagementAccess();
    if (!guard.ok) {
      throw new Error(guard.error);
    }

    await prisma.$transaction(async (tx) => {
      await tx.schoolClassSubject.deleteMany({
        where: {
          school_id: schoolId,
        },
      });

      if (classSubjectPairs.length === 0) return;

      const existingClassSubjects = await tx.classSubject.findMany({
        where: {
          OR: classSubjectPairs.map((pair) => ({
            class_id: pair.class_id,
            subject_id: pair.subject_id,
          })),
        },
      });

      const existingSet = new Set(
        existingClassSubjects.map((cs) => `${cs.class_id}-${cs.subject_id}`),
      );

      const missingPairs = classSubjectPairs.filter(
        (pair) => !existingSet.has(`${pair.class_id}-${pair.subject_id}`),
      );

      if (missingPairs.length > 0) {
        await tx.classSubject.createMany({
          data: missingPairs.map((pair) => ({
            class_id: pair.class_id,
            subject_id: pair.subject_id,
          })),
          skipDuplicates: true,
        });
      }

      const finalClassSubjects = await tx.classSubject.findMany({
        where: {
          OR: classSubjectPairs.map((pair) => ({
            class_id: pair.class_id,
            subject_id: pair.subject_id,
          })),
        },
      });

      await tx.schoolClassSubject.createMany({
        data: finalClassSubjects.map((cs) => ({
          school_id: schoolId,
          class_subject_id: cs.id,
        })),
        skipDuplicates: true,
      });
    });

    revalidatePath(`/superadmin/schoolManagement/${schoolId}`);
    revalidateTag("schools", "max");
    return { success: true };
  } catch (error) {
    logger.error(`Failed to update school class subjects: ${error}`);
    return { success: false, error: "Failed to update school subjects" };
  }
}
