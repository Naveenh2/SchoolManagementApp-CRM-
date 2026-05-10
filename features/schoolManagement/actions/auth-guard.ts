"use server";

import { getAuthUser } from "@/lib/auth";
import { canAccessSchoolManagement } from "@/lib/auth/roles";

export async function assertSchoolManagementAccess(): Promise<
  { ok: true } | { ok: false; error: string }
> {
  const session = await getAuthUser();
  if (!session || !canAccessSchoolManagement(session.role)) {
    return { ok: false, error: "Unauthorized" };
  }
  return { ok: true };
}
