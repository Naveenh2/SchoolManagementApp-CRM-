"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { MAX_IMAGE_SIZE_BYTES, MAX_IMAGE_SIZE_LABEL } from "@/lib/schoolManagement/imageConfig";
import { updateSchoolFormSchema } from "@/schemas/school.schema";
import { assertSchoolManagementAccess } from "@/features/schoolManagement/actions/auth-guard";

export async function updateSchoolAction(
  schoolId: number,
  _prevState: { error: string },
  formData: FormData,
) {
  const raw = {
    name: formData.get("name"),
    keyword: formData.get("keyword"),
    custom_domain: formData.get("custom_domain"),
    is_active: formData.get("is_active"),
    image_upload_cleared: formData.get("image_upload_cleared"),
  };
  
  const studentLimitRaw = formData.get("student_limit") as string;
  const studentLimit = studentLimitRaw ? parseInt(studentLimitRaw, 10) : 100;

  const parsed = updateSchoolFormSchema.safeParse(raw);
  if (!parsed.success) {
    const firstError = parsed.error.flatten().fieldErrors;
    const msg =
      firstError.name?.[0] ?? firstError.keyword?.[0] ?? "Invalid form data";
    return { error: msg };
  }

  const guard = await assertSchoolManagementAccess();
  if (!guard.ok) {
    return { error: guard.error };
  }

  const { name, keyword, custom_domain, is_active, image_upload_cleared } =
    parsed.data;
  const imageFile = formData.get("image_upload");

  const existingSchool = await prisma.school.findUnique({
    where: { id: schoolId },
  });

  if (!existingSchool) {
    return { error: "School not found" };
  }

  let logoDataUrl: string | null = existingSchool.logo_data_url;

  if (image_upload_cleared) {
    logoDataUrl = null;
  }
  if (imageFile instanceof File && imageFile.size > 0) {
    if (imageFile.size > MAX_IMAGE_SIZE_BYTES) {
      return { error: `Image must be less than ${MAX_IMAGE_SIZE_LABEL}` };
    }

    const bytes = await imageFile.arrayBuffer();
    const buffer = Buffer.from(bytes);

    logoDataUrl = `data:${imageFile.type};base64,${buffer.toString("base64")}`;
  }

  // ---- Favicon handling ----
  const faviconFile = formData.get("favicon_upload");
  const faviconCleared = formData.get("favicon_upload_cleared") === "true";
  let faviconUrl: string | null = existingSchool.favicon_url;

  if (faviconCleared) {
    faviconUrl = null;
  }
  if (faviconFile instanceof File && faviconFile.size > 0) {
    if (faviconFile.size > MAX_IMAGE_SIZE_BYTES) {
      return { error: `Favicon must be less than ${MAX_IMAGE_SIZE_LABEL}` };
    }

    const bytes = await faviconFile.arrayBuffer();
    const buffer = Buffer.from(bytes);

    faviconUrl = `data:${faviconFile.type};base64,${buffer.toString("base64")}`;
  }

  await prisma.school.update({
    where: { id: schoolId },
    data: {
      name,
      keyword,
      custom_domain,
      is_active: is_active ?? false,
      logo_data_url: logoDataUrl,
      favicon_url: faviconUrl,
      student_limit: studentLimit,
    },
  });

  revalidatePath(`/superadmin/schoolManagement/${schoolId}`);
  revalidateTag("schools", "max");
  redirect(`/superadmin/schoolManagement/${schoolId}`);
}
