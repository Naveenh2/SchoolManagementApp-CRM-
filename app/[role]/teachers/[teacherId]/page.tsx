import { auth } from "@/auth";
import { redirect, notFound } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { getTeacherDashboardData } from "@/features/teacher-dashboard/queries/getTeacherDashboardData";

import { StatsCards } from "@/features/teacher-dashboard/components/dashboard/stats-cards";
import { PerformanceChart } from "@/features/teacher-dashboard/components/performance-chart";
import { StudentActivity } from "@/features/teacher-dashboard/components/dashboard/student-activity";
import { WeakTopics } from "@/features/teacher-dashboard/components/dashboard/weak-topics";
import { TopStudents } from "@/features/teacher-dashboard/components/dashboard/top-students";
import { UnderperformingStudents } from "@/features/teacher-dashboard/components/dashboard/underperforming-students";
import { DashboardFilters } from "@/features/teacher-dashboard/components/dashboard/dashboard-filters";

export default async function TeacherReportPage({
  params,
  searchParams,
}: {
  params: Promise<{ role: string; teacherId: string }>;
  searchParams: Promise<{ classId?: string; subjectId?: string }>;
}) {
  const session = await auth();
  if (!session?.user?.userId || !session.user.schoolId) {
    redirect("/login");
  }

  const resolvedParams = await params;
  if (resolvedParams.role !== "principal") {
    // Only principals can view another teacher's report
    notFound();
  }

  const teacherId = Number(resolvedParams.teacherId);
  if (isNaN(teacherId)) notFound();

  const sp = await searchParams;
  const filterClassId = sp.classId ? Number(sp.classId) : undefined;
  const filterSubjectId = sp.subjectId ? Number(sp.subjectId) : undefined;

  // We reuse the teacher dashboard query, passing the specific teacher's ID
  return <TeacherReportRenderer teacherId={teacherId} schoolId={Number(session.user.schoolId)} filterClassId={filterClassId} filterSubjectId={filterSubjectId} role={resolvedParams.role} />
}

async function TeacherReportRenderer({ teacherId, schoolId, filterClassId, filterSubjectId, role }: { teacherId: number, schoolId: number, filterClassId?: number, filterSubjectId?: number, role: string }) {
  // getTeacherDashboardData internally validates the user role of the passed ID.
  const data = await getTeacherDashboardData(
    teacherId,
    schoolId,
    filterClassId,
    filterSubjectId
  );

  const chartData = data.assignedSubjects.map((sub) => ({
    name: `${sub.class.name} – ${sub.subject.name}`,
    accuracy: sub.accuracy,
    progress: sub.progress,
  }));

  const averageAccuracy = data.overallAccuracy;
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
          <div className="mb-4">
            <Link
              href={`/${role}/teachers`}
              className="inline-flex items-center text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              <ArrowLeft className="w-4 h-4 mr-1.5" />
              Back to Teachers
            </Link>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Teacher Report: {data.teacherName}
          </h1>
          <p className="text-muted-foreground mt-1 text-sm sm:text-base">
            {filterLabel
              ? `Showing data for: ${filterLabel}`
              : "Overview of all classes and subjects assigned to this teacher."}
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
          description="Accuracy & progress across assigned class subjects"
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
