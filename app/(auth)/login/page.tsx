import LoginForm from "@/features/auth/forms/login-form";
import { redirect } from "next/navigation";
import { getAuthUser, ROLE_DEFAULT_PATH } from "@/lib/auth";
import { getTenantKeyword } from "@/lib/tenant-context";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ passwordChanged?: string }>;
}) {
  const user = await getAuthUser();
  if (user) {
    redirect(ROLE_DEFAULT_PATH[user.role]);
  }
  const customDomainKeyword = await getTenantKeyword();
  const { passwordChanged } = await searchParams;
  return (
    <LoginForm
      showPasswordChangedMessage={!!passwordChanged}
      customDomainKeyword={customDomainKeyword}
    />
  );
}
