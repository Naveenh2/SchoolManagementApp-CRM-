import ChangePasswordForm from "@/features/auth/forms/change-password-form";
import { getAuthUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserChangePasswordDefaults } from "@/features/auth/services/change-password.service";

export default async function ChangePasswordPage() {
  const user = await getAuthUser();
  if (!user) redirect("/login");

  const defaults = await getUserChangePasswordDefaults(user.userId);

  return (
    <ChangePasswordForm 
      defaultEmail={defaults.email} 
      defaultMobile={defaults.mobile} 
    />
  );
}
