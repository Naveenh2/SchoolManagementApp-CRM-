import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import TeacherDashboard, { type DashboardUserStat } from "@/features/teacher-dashboard/components/teacher-dashboard";
import { getStudentsStats, getOverallMetrics } from "@/lib/teacher/data";
import { getAssignedClassSubjects } from "@/lib/role-filter";
import { Prisma } from "@prisma/client";

export default async function StudentsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string; sort?: string }>;
}) {
  const session = await auth();
  if (!session?.user?.userId) redirect("/login");
  
  const sp = await searchParams;
  const query = sp.q || "";
  const page = parseInt(sp.page || "1", 10);
  const sort = sp.sort || "name_asc";
  const take = 10;
  const skip = (page - 1) * take;



  const assignedClassSubjects = await getAssignedClassSubjects({
    id: session.user.userId,
    role: session.user.role,
    schoolId: session.user.schoolId,
  });

  const csIds = assignedClassSubjects.map((acs) => acs.class_subject_id);

  if (csIds.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-center">
         <h1 className="text-2xl font-bold text-slate-900 mb-2">My Students</h1>
         <p className="text-slate-500">No classes assigned to you yet.</p>
      </div>
    );
  }

  const whereCondition: Prisma.UserWhereInput = {
    role: "student",
    school_id: session.user.schoolId,
    user_class_subject: { some: { class_subject_id: { in: csIds } } },
    ...(query ? {
      OR: [
        { name: { contains: query, mode: "insensitive" } },
        { login_id: { contains: query, mode: "insensitive" } }
      ]
    } : {})
  };

  const [totalStudents, students, allEnrolledStudents] = await Promise.all([
    prisma.user.count({ where: whereCondition }),
    prisma.user.findMany({
      where: whereCondition,
      select: {
        id: true,
        login_id: true,
        name: true,
        email: true,
        user_class_subject: {
          where: { class_subject_id: { in: csIds } },
          select: {
            class_subject: {
              select: { class: { select: { name: true } } },
            },
          },
          take: 1,
        },
      },
      orderBy: { name: "asc" }
    }),
     prisma.user.findMany({
      where: {
        role: "student",
        school_id: session.user.schoolId,
        user_class_subject: { some: { class_subject_id: { in: csIds } } }
      },
      select: { id: true }
    })
  ]);

  const studentIds = students.map(s => s.id);
  const allStudentIds = allEnrolledStudents.map(s => s.id);

  let studentStats: DashboardUserStat[] = [];
  let avgAccuracy = 0;
  let totalProgress = 0;

  const [{ accMap, progMap }, metrics] = await Promise.all([
    getStudentsStats({ studentIds, csIds }),
    getOverallMetrics({ studentIds: allStudentIds, csIds })
  ]);

  avgAccuracy = metrics.avgAccuracy;
  totalProgress = metrics.totalProgress;

  if (studentIds.length > 0) {
    studentStats = students.map(student => ({
      id: student.id,
      loginId: student.login_id,
      name: student.name,
      email: student.email,
      className: student.user_class_subject[0]?.class_subject?.class?.name ?? undefined,
      accuracy: accMap.get(student.id) || 0,
      progress: progMap.get(student.id) || 0
    })).sort((a, b) => {
      switch (sort) {
        case "accuracy_asc": return a.accuracy - b.accuracy || a.name.localeCompare(b.name);
        case "accuracy_desc": return b.accuracy - a.accuracy || a.name.localeCompare(b.name);
        case "progress_asc": return a.progress - b.progress || a.name.localeCompare(b.name);
        case "progress_desc": return b.progress - a.progress || a.name.localeCompare(b.name);
        case "name_desc": return b.name.localeCompare(a.name);
        default: return a.name.localeCompare(b.name);
      }
    });
  }

  const studentsPage = studentStats.slice(skip, skip + take);

  return (
    <TeacherDashboard
      title="Students"
      metrics={{
        avgAccuracy,
        totalProgress,
        accuracyLabel: "Overall Student Accuracy",
        progressLabel: "Overall Student Progress",
      }}
      table={{
        title: "All Enrolled Students",
        users: studentsPage,
        totalUsers: totalStudents,
        searchQuery: query,
        progressLabel: "Overall Progress",
        sort,
        entityName: "Student",
        reportBasePath: `/${session.user.role}/students`
      }}
    />
  );
}