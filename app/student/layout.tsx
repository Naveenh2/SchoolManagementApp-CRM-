import { getRequiredAuthUser } from "@/lib/auth";
import { cookies } from "next/headers";
import {
  getStudentAccuracyAndProgress,
  getStudentXpAndStreak,
  getStudentAvatar,
} from "@/features/student/actions/student.action";
import TopNav from "@/components/layout/TopNav";
import StudentSideNavWrapper from "@/components/student/dashboard/StudentSideNavWrapper";
import { getTenantFromDomain } from "@/lib/tenant-context";
import { TourProvider } from "@/components/tour/TourProvider";
import { clearTourCookieAction } from "@/features/student/actions/tour.action";
import {
  STUDENT_TOUR_MOBILE_EXCLUDED_TARGETS,
  STUDENT_TOUR_STEPS,
} from "@/constants/student-tour.constants";

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  const session = await getRequiredAuthUser();

  const [{ overallAccuracy }, { totalXp }, tenant, { avatarUrl, name: userName }] = await Promise.all([
    getStudentAccuracyAndProgress(session.userId),
    getStudentXpAndStreak(session.userId),
    getTenantFromDomain(),
    getStudentAvatar(session.userId),
  ]);

  const schoolName = tenant?.name || "Prepdha";
  const logoUrl = tenant?.logo_data_url ?? null;

  // Check for the tour trigger cookie
  const cookieStore = await cookies();
  const showTourCookie = cookieStore.get("prepdha_show_tour");
  const initialShowTour = !!showTourCookie;

  return (
    
    <div className="fixed inset-0 z-0 flex flex-col overflow-hidden bg-background">
      <TourProvider
        steps={STUDENT_TOUR_STEPS}
        mobileExcludedTargets={STUDENT_TOUR_MOBILE_EXCLUDED_TARGETS}
        initialShowTour={initialShowTour}
        onTourEnd={clearTourCookieAction}
      >
        <TopNav
          variant="student"
          schoolName={schoolName}
          logoUrl={logoUrl}
          overallAccuracy={overallAccuracy}
          totalXp={totalXp}
          avatarUrl={avatarUrl ?? undefined}
          userName={userName}
          showMobileMenu
        />
        <div className="flex min-h-0 flex-1 overflow-hidden pt-[65px]">
          <StudentSideNavWrapper>{children}</StudentSideNavWrapper>
        </div>
      </TourProvider>
    </div>
  );
}
