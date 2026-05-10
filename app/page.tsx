import { getAuthUser, ROLE_DEFAULT_PATH } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function Home() {
  const user = await getAuthUser();
  if (user) {
    redirect(ROLE_DEFAULT_PATH[user.role]);
  }
  redirect("/login");
}
