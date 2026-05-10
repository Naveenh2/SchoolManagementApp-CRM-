import ForgotPasswordForm from "@/features/auth/forms/forgot-password-form";
import { getTenantKeyword } from "@/lib/tenant-context";

export const metadata = {
  title: "Forgot Password | PrepDha",
  description: "Reset your PrepDha account password using your mobile number.",
};

export default async function ForgotPasswordPage() {
  const customDomainKeyword = await getTenantKeyword();
  return <ForgotPasswordForm customDomainKeyword={customDomainKeyword} />;
}
