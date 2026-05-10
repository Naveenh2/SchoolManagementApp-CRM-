"use server";

import { logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function revertSchoolDeletion(schoolId: number) {
    try {
        await prisma.school.update({
            where: { id: schoolId },
            data: {
                deleted_at: null,
                is_active: true,
            },
        });

        revalidatePath("/superadmin/schoolManagement");
        revalidatePath(`/superadmin/schoolManagement/${schoolId}`);
        return { success: true };
    } catch (error) {
        logger.error(`Failed to revert school deletion: ${error}`);
        return { success: false, error: "Failed to revert deletion" };
    }
}