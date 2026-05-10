"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import {
  getSchoolByKeyword,
  getSchoolByCustomDomain,
} from "@/lib/schoolManagement/data";
import {
  MAX_IMAGE_SIZE_BYTES,
  MAX_IMAGE_SIZE_LABEL,
} from "@/lib/schoolManagement/imageConfig";
import { createSchoolFormSchema } from "@/schemas/school.schema";
import { assertSchoolManagementAccess } from "@/features/schoolManagement/actions/auth-guard";

export type CreateSchoolFormState = { error?: string };

export async function createSchoolAction(
  _prevState: CreateSchoolFormState,
  formData: FormData,
): Promise<CreateSchoolFormState> {
  const raw = {
    keyword: formData.get("keyword"),
    name: formData.get("name"),
    custom_domain: formData.get("custom_domain"),
    is_active: formData.get("is_active"),
    image_upload_cleared: formData.get("image_upload_cleared"),
  };

  const parsed = createSchoolFormSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors = parsed.error.flatten().fieldErrors;
    const msg =
      fieldErrors.keyword?.[0] ??
      fieldErrors.name?.[0] ??
      fieldErrors.custom_domain?.[0] ??
      "Invalid form data";
    return { error: msg };
  }

  const guard = await assertSchoolManagementAccess();
  if (!guard.ok) {
    return { error: guard.error };
  }

  const { keyword, name, custom_domain, is_active, image_upload_cleared } =
    parsed.data;
  const imageFile = formData.get("image_upload");
  const faviconFile = formData.get("favicon_upload");

  const existing = await getSchoolByKeyword(keyword);
  if (existing) {
    return { error: "Keyword already exists" };
  }

  if (custom_domain) {
    const existingDomain = await getSchoolByCustomDomain(custom_domain);
    if (existingDomain) {
      return { error: "Custom domain already exists" };
    }
  }

  // ---- Logo handling ----
  let base64Image: string | null = null;

  if (imageFile instanceof File && imageFile.size > 0 && !image_upload_cleared) {
    if (imageFile.size > MAX_IMAGE_SIZE_BYTES) {
      return { error: `Image must be less than ${MAX_IMAGE_SIZE_LABEL}` };
    }

    const bytes = await imageFile.arrayBuffer();
    const buffer = Buffer.from(bytes);

    base64Image = `data:${imageFile.type};base64,${buffer.toString("base64")}`;
  }

  // ---- Favicon handling ----
  let base64Favicon: string | null = null;

  if (faviconFile instanceof File && faviconFile.size > 0) {
    if (faviconFile.size > MAX_IMAGE_SIZE_BYTES) {
      return { error: `Favicon must be less than ${MAX_IMAGE_SIZE_LABEL}` };
    }

    const bytes = await faviconFile.arrayBuffer();
    const buffer = Buffer.from(bytes);

    base64Favicon = `data:${faviconFile.type};base64,${buffer.toString("base64")}`;
  }

  await prisma.school.create({
    data: {
      keyword,
      name,
      custom_domain,
      is_active,
      logo_data_url: base64Image,
      favicon_url: base64Favicon,
    },
  });

  revalidatePath("/superadmin/schoolManagement", "page");
  revalidateTag("schools", "max");

  redirect("/superadmin/schoolManagement");
}
