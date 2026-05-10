import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import TeacherStudentReport from "@/features/teacher-dashboard/components/teacher-student-report";
import { getAssignedClassSubjects } from "@/lib/role-filter";

export default async function StudentMasterDetail({
  params,
  searchParams
}: {
  params: Promise<{ studentId: string; role: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const session = await auth();
  if (!session?.user?.userId) redirect("/login");
  
  const resolvedParams = await params;
  const sId = Number(resolvedParams.studentId);
  const userRolePath = resolvedParams.role;
  const resolvedSearchParams = await searchParams;

  const classId = resolvedSearchParams.classId ? Number(resolvedSearchParams.classId) : undefined;
  const subjectId = resolvedSearchParams.subjectId ? Number(resolvedSearchParams.subjectId) : undefined;
  const classSubjectId = resolvedSearchParams.classSubjectId ? Number(resolvedSearchParams.classSubjectId) : undefined;

  let csIds: number[] = [];
  let subtitle = "";
  let progressTitle = "";
  let topicColumnType: "class" | "subject" | "book" = "book";
  let emptyMessage = "";

  const assignedClassSubjects = await getAssignedClassSubjects({
    id: session.user.userId,
    role: session.user.role,
    schoolId: session.user.schoolId,
  });

  if (classId) {
    const classRecord = await prisma.class.findUnique({ where: { id: classId } });
    csIds = assignedClassSubjects
      .filter((acs) => acs.class_subject.class.id === classId)
      .map((acs) => acs.class_subject_id);
      
    subtitle = `Class: ${classRecord?.name}`;
    progressTitle = "Class Progress";
    topicColumnType = "subject";
    emptyMessage = "No topics found for this class.";
  } else if (subjectId) {
    const subjectRecord = await prisma.subject.findUnique({ where: { id: subjectId } });
    csIds = assignedClassSubjects
      .filter((acs) => acs.class_subject.subject.id === subjectId)
      .map((acs) => acs.class_subject_id);

    subtitle = `Subject: ${subjectRecord?.name}`;
    progressTitle = "Subject Progress";
    topicColumnType = "class";
    emptyMessage = "No topics found for this subject.";
  } else if (classSubjectId) {
     const classSubject = await prisma.classSubject.findUnique({
      where: { id: classSubjectId },
      include: { subject: true, class: true }
    });
    csIds = [classSubjectId];
    subtitle = `${classSubject?.class?.name} • ${classSubject?.subject?.name}`;
    progressTitle = "Course Progress";
    topicColumnType = "book";
    emptyMessage = "No topics found for this class.";
  } else {
    // Fallback to all overlapping classes between teacher and student
    const studentUser = await prisma.user.findUnique({
      where: { id: sId },
      include: { user_class_subject: true }
    });
    
    if (studentUser) {
      const studentCsIds = studentUser.user_class_subject.map(ucs => ucs.class_subject_id);
      csIds = assignedClassSubjects
        .filter(acs => studentCsIds.includes(acs.class_subject_id))
        .map(acs => acs.class_subject_id);
    }
    
    if (csIds.length === 0) {
      // In worst case fallback to all teacher's subjects
      csIds = assignedClassSubjects.map(acs => acs.class_subject_id);
    }

    subtitle = "Overall Progress";
    progressTitle = "Overall Progress";
    topicColumnType = "subject";
    emptyMessage = "No assigned topics found.";
  }

  return (
    <TeacherStudentReport
      studentId={sId}
      csIds={csIds}
      subtitle={subtitle}
      progressTitle={progressTitle}
      topicColumnType={topicColumnType}
      emptyMessage={emptyMessage}
      role={userRolePath}
    />
  );
}
