import { Sidebar } from "@/features/teacher-dashboard/components/sidebar";
import TopNav from "@/components/layout/TopNav";
import { ReactNode } from "react";
import { Nunito } from "next/font/google";

const nunito = Nunito({
  subsets: ["latin"],
});

import { getTenantFromDomain } from "@/lib/tenant-context";
import { TypographyProvider } from "@/lib/contexts/typography/TypographyProvider";
import { getRequiredAuthUser } from "@/lib/auth";
import { getStudentAvatar } from "@/features/student/actions/student.action";
import { notFound } from "next/navigation";

export default async function DashboardLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ role: string }>;
}) {
  const resolvedParams = await params;
  if (resolvedParams.role !== "teacher" && resolvedParams.role !== "principal") {
    notFound();
  }

  const session = await getRequiredAuthUser();
  const role = session.role;
  const [tenant, { name: userName, avatarUrl }] = await Promise.all([
    getTenantFromDomain(),
    getStudentAvatar(session.userId),
  ]);
  const schoolName = tenant?.name || "Prepdha";

  return (
    <TypographyProvider>
      <div className={`flex flex-col h-screen bg-background w-full ${nunito.className}`}>
        <TopNav
          variant="staff"
          schoolName={schoolName}
          logoUrl={tenant?.logo_data_url ?? null}
          homeHref={`/${resolvedParams.role}`}
          userName={userName}
          avatarUrl={avatarUrl ?? undefined}
          showMobileMenu
        />
        {/* flex row fills the rest of the viewport BELOW the fixed 65px topnav */}
        <div className="flex flex-1 pt-[65px] overflow-hidden">
          <Sidebar role={role} />
          <div className="flex-1 overflow-y-auto">
            <div className="w-full min-h-full p-4 md:p-8 lg:p-10">
              {children}
            </div>
          </div>
        </div>
      </div>
    </TypographyProvider>
  );
}
