import { prisma } from "@/lib/prisma";

export async function getAssignedClassSubjects(user: { id: number; role: string; schoolId: number }) {
  // Both Teacher and Principal have access ONLY to specifically assigned classes/subjects set by the admin
  const assignedSubjects = await prisma.userClassSubject.findMany({
    where: { user_id: user.id },
    select: {
      class_subject_id: true,
      class_subject: {
        select: {
          class: { select: { id: true, name: true } },
          subject: { select: { id: true, name: true } },
        },
      },
    },
  });

  return assignedSubjects;
}
