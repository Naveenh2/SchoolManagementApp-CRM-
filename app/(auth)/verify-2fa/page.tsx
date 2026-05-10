import { redirect } from "next/navigation";
import { getAuthUser } from "@/lib/auth/auth";
import VerifyTotpForm from "./verify-totp-form";

export const metadata = { title: "Two-Factor Verification | Prepdha" };

export default async function VerifyTwoFactorPage() {
  const session = await getAuthUser();

  // Must be logged in at all
  if (!session) redirect("/login");

  // Only superadmins with a pending 2FA state should be here
  if (session.role !== "superadmin" || !session.twoFactorPending) {
    redirect("/superadmin");
  }

  return <VerifyTotpForm />;
}
