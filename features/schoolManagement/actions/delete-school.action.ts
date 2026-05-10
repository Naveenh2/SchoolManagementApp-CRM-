"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { deleteSchoolFormSchema } from "@/schemas/school.schema";
import { assertSchoolManagementAccess } from "@/features/schoolManagement/actions/auth-guard";

export async function deleteSchool(formData: FormData) {
  const raw = { id: formData.get("id") };
  const parsed = deleteSchoolFormSchema.safeParse(raw);
  if (!parsed.success) return;

  const guard = await assertSchoolManagementAccess();
  if (!guard.ok) {
    redirect("/unauthorized");
  }

  const { id } = parsed.data;

  const existingSchool = await prisma.school.findUnique({
    where: { id },
  });

  if (!existingSchool) return;

  await prisma.school.update({
    where: { id },
    data: { 
      deleted_at: new Date(),
      is_active: false,
    },
  });

  revalidatePath("/superadmin/schoolManagement");
  revalidateTag("schools", "max");
  redirect("/superadmin/schoolManagement");
}
