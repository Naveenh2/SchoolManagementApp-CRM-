import { redirect } from "next/navigation";
import { checkParentDashboardAccessAction } from "@/features/auth/actions/parent-otp.action";
import { auth } from "@/auth";

export default async function ParentDashboardPage() {
  const session = await auth();
  if (!session?.user?.userId) {
    redirect("/login");
  }

  const { hasAccess } = await checkParentDashboardAccessAction();

  if (!hasAccess) {
    redirect("/student/dashboard");
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50 flex-col gap-4">
      <h1 className="text-4xl font-bold text-gray-800">Parent Dashboard</h1>
      <p className="text-gray-500 text-sm">Welcome to the Parent Dashboard. Access granted via OTP verification.</p>
    </div>
  );
}
