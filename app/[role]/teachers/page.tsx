import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { redirect, notFound } from "next/navigation";
import TeacherDashboard from "@/features/teacher-dashboard/components/teacher-dashboard";
import { Prisma } from "@prisma/client";
import { getAssignedClassSubjects } from "@/lib/role-filter";
import { getTeacherDashboardData } from "@/features/teacher-dashboard/queries/getTeacherDashboardData";

export default async function TeachersPage({
  searchParams,
  params,
}: {
  searchParams: Promise<{ q?: string; page?: string; sort?: string }>;
  params: Promise<{ role: string }>;
}) {
  const session = await auth();
  if (!session?.user?.userId) redirect("/login");
  
  const resolvedParams = await params;
  if (resolvedParams.role !== "principal") {
    // Only principals can view the teachers list
    notFound();
  }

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
         <h1 className="text-2xl font-bold text-slate-900 mb-2">School Teachers</h1>
         <p className="text-slate-500">No classes assigned to you yet.</p>
      </div>
    );
  }

  const whereCondition: Prisma.UserWhereInput = {
    role: "teacher",
    school_id: session.user.schoolId,
    user_class_subject: { some: { class_subject_id: { in: csIds } } },
    ...(query ? {
      OR: [
        { name: { contains: query, mode: "insensitive" } },
        { login_id: { contains: query, mode: "insensitive" } }
      ]
    } : {})
  };

  const [totalTeachers, teachers] = await Promise.all([
    prisma.user.count({ where: whereCondition }),
    prisma.user.findMany({
      where: whereCondition,
      select: {
        id: true,
        login_id: true,
        name: true,
        email: true,
        user_class_subject: {
          select: {
            class_subject: {
              select: { class: { select: { name: true } } },
            },
          },
        },
      },
      orderBy: { name: "asc" }
    })
  ]);

  const teachersPageRaw = teachers.slice(skip, skip + take);

  const teacherStatsPromises = teachersPageRaw.map(async (teacher) => {
      // Calculate each teacher's actual dashboard stats!
      const teacherData = await getTeacherDashboardData(teacher.id, session.user.schoolId);
      
      const tAvgAcc = teacherData.assignedSubjects.length > 0 
        ? Math.round(teacherData.assignedSubjects.reduce((acc, s) => acc + s.accuracy, 0) / teacherData.assignedSubjects.length) 
        : 0;

      const tAvgProg = teacherData.assignedSubjects.length > 0 
        ? Math.round(teacherData.assignedSubjects.reduce((acc, s) => acc + s.progress, 0) / teacherData.assignedSubjects.length) 
        : 0;

      return {
        id: teacher.id,
        loginId: teacher.login_id,
        name: teacher.name,
        email: teacher.email,
        className: undefined, // Removed Class column as requested
        accuracy: tAvgAcc,
        progress: tAvgProg
      };
  });

  let teacherStats = await Promise.all(teacherStatsPromises);

  // Sort them dynamically if needed
  teacherStats = teacherStats.sort((a, b) => {
    switch (sort) {
      case "name_desc": return b.name.localeCompare(a.name);
      case "progress_desc": return b.progress - a.progress;
      case "accuracy_desc": return b.accuracy - a.accuracy;
      default: return a.name.localeCompare(b.name);
    }
  });

  const principalData = await getTeacherDashboardData(session.user.userId, session.user.schoolId);
  const pAvgAcc = principalData.overallAccuracy;
  const pAvgProg = principalData.assignedSubjects.length > 0 
    ? Math.round(principalData.assignedSubjects.reduce((acc, s) => acc + s.progress, 0) / principalData.assignedSubjects.length) 
    : 0;

  return (
    <TeacherDashboard
      title="School Teachers"
      metrics={{
        avgAccuracy: pAvgAcc,
        totalProgress: pAvgProg,
        accuracyLabel: "Overall Class Accuracy",
        progressLabel: "Overall Class Progress",
      }}
      table={{
        title: "All Enrolled Teachers",
        users: teacherStats,
        totalUsers: totalTeachers,
        searchQuery: query,
        progressLabel: "Avg Class Progress",
        accuracyLabel: "Avg Class Accuracy",
        sort,
        entityName: "Teacher",
        reportBasePath: `/${session.user.role}/teachers` // implementation for individual teacher reports
      }}
    />
  );
}
