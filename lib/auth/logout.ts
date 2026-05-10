"use server";

import { signOut } from "@/auth";
import { cookies } from "next/headers";

export async function logout() {
  const cookieStore = await cookies();
  cookieStore.delete("parent_dashboard_access");
  await signOut({ redirectTo: "/login" });
}
