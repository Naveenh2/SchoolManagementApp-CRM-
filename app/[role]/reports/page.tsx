import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getAssignedClassSubjects } from "@/lib/role-filter";
import ReportsClient from "./reports-client";

export default async function ReportsPage() {
  const session = await auth();
  if (!session?.user?.userId || !session.user.schoolId) {
    redirect("/login");
  }

  const userId = session.user.userId;
  const schoolId = session.user.schoolId;

  // Fetch assigned class subjects
  const assignedCSubs = await getAssignedClassSubjects({
    id: userId,
    role: session.user.role,
    schoolId,
  });

  const csIds = assignedCSubs.map((a) => a.class_subject_id);

  // Fetch student accuracy data grouped by class_subject_id for the report
  const [topicProgress, students] = await Promise.all([
    prisma.studentTopicProgress.groupBy({
      by: ["class_subject_id"],
      where: {
        class_subject_id: { in: csIds },
        student: { role: "student", school_id: schoolId },
      },
      _avg: { accuracy: true },
      _count: { student_id: true },
    }),
    prisma.user.findMany({
      where: {
        role: "student",
        school_id: schoolId,
        user_class_subject: { some: { class_subject_id: { in: csIds } } },
      },
      select: { id: true, name: true, email: true, login_id: true },
    }),
  ]);

  const reportData = assignedCSubs.map((a) => {
    const prog = topicProgress.find((t) => t.class_subject_id === a.class_subject_id);
    return {
      class_subject_id: a.class_subject_id,
      className: a.class_subject.class.name,
      subjectName: a.class_subject.subject.name,
      avgAccuracy: prog ? Math.round(Number(prog._avg.accuracy) || 0) : 0,
      studentCount: prog ? prog._count.student_id : 0,
    };
  });

  return (
    <div className="space-y-6 w-full">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
          Analytics &amp; Reports
        </h1>
        <p className="text-muted-foreground mt-1 text-sm sm:text-base">
          View performance insights and export data for your classes.
        </p>
      </div>
      {/* Export Cards + Class Table */}
      <ReportsClient reportData={reportData} students={students} />
    </div>
  );
}
