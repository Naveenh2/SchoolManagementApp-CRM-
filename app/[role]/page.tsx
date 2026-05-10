import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getTeacherDashboardData } from "@/features/teacher-dashboard/queries/getTeacherDashboardData";

import { StatsCards } from "@/features/teacher-dashboard/components/dashboard/stats-cards";
import { PerformanceChart } from "@/features/teacher-dashboard/components/performance-chart";
import { StudentActivity } from "@/features/teacher-dashboard/components/dashboard/student-activity";
import { WeakTopics } from "@/features/teacher-dashboard/components/dashboard/weak-topics";
import { TopStudents } from "@/features/teacher-dashboard/components/dashboard/top-students";
import { UnderperformingStudents } from "@/features/teacher-dashboard/components/dashboard/underperforming-students";
import { DashboardFilters } from "@/features/teacher-dashboard/components/dashboard/dashboard-filters";

export default async function TeacherDashboard({
  params: _params,
  searchParams,
}: {
  params: Promise<{ role: string }>;
  searchParams: Promise<{ classId?: string; subjectId?: string }>;
}) {
  const session = await auth();
  if (!session?.user?.userId || !session.user.schoolId) {
    redirect("/login");
  }

  const sp = await searchParams;
  const filterClassId = sp.classId ? Number(sp.classId) : undefined;
  const filterSubjectId = sp.subjectId ? Number(sp.subjectId) : undefined;

  const data = await getTeacherDashboardData(
    session.user.userId,
    session.user.schoolId,
    filterClassId,
    filterSubjectId
  );

  const chartData = data.assignedSubjects.map((sub) => ({
    name: `${sub.class.name} – ${sub.subject.name}`,
    accuracy: sub.accuracy,
    progress: sub.progress,
  }));

  const averageAccuracy = data.overallAccuracy;

  // Label for active filter state
  const filterLabel =
    filterClassId || filterSubjectId
      ? [
          filterClassId
            ? `Class ${data.uniqueClasses.find((c) => c.id === filterClassId)?.name ?? filterClassId}`
            : null,
          filterSubjectId
            ? data.uniqueSubjects.find((s) => s.id === filterSubjectId)?.name ?? `Subject ${filterSubjectId}`
            : null,
        ]
          .filter(Boolean)
          .join(" · ")
      : null;

  return (
    <div className="space-y-8 w-full">
      {/* Header + Filters */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Welcome back, {data.teacherName} 👋
          </h1>
          <p className="text-muted-foreground mt-1 text-sm sm:text-base">
            {filterLabel
              ? `Showing data for: ${filterLabel}`
              : "Here's what's happening with your classes today."}
          </p>
        </div>

        <Suspense fallback={null}>
          <DashboardFilters
            classes={data.uniqueClasses}
            subjects={data.uniqueSubjects}
            selectedClassId={filterClassId}
            selectedSubjectId={filterSubjectId}
          />
        </Suspense>
      </div>

      {/* Stats */}
      <StatsCards
        totalEnrolledStudents={data.totalEnrolledStudents}
        totalClasses={data.uniqueClasses.length}
        totalSubjects={data.uniqueSubjects.length}
        averageAccuracy={averageAccuracy}
        activeStudentsToday={data.activeStudentsToday}
      />

      {/* Chart + Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <PerformanceChart
          title="Class Performance"
          description="Accuracy & progress across your assigned class subjects"
          data={chartData}
        />
        <StudentActivity activities={data.recentActivity} />
      </div>

      {/* Weak Topics + Top Students + Underperforming */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <WeakTopics topics={data.weakTopics} />
        <TopStudents students={data.topStudents} />
        <UnderperformingStudents students={data.underperformingStudents} />
      </div>
    </div>
  );
}
