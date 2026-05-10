"use server";

import { cookies } from "next/headers";

export async function clearTourCookieAction() {
  const cookieStore = await cookies();
  cookieStore.delete("prepdha_show_tour");
}
