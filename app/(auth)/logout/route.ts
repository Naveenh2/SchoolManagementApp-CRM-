import { redirect } from "next/navigation";
import { signOut } from "@/auth";
import { cookies } from "next/headers";

export async function GET() {
  const cookieStore = await cookies();
  cookieStore.delete("parent_dashboard_access");
  
  await signOut({ redirect: false });
  redirect("/login");
}
