import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { logger } from "@/lib/logger"

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ studentId: string }> }
) {
  const { studentId: studentIdStr } = await params;
  const studentId = parseInt(studentIdStr)

  if (isNaN(studentId)) {
    return NextResponse.json({ error: 'Invalid student ID' }, { status: 400 })
  }

  try {
    const badges = await prisma.studentBadge.findMany({
      where: { student_id: studentId },
      orderBy: { earned_at: 'desc' },
      include: {
        badge: true,
        class_subject: {
          include: { subject: true }
        }
      }
    });

    const formattedBadges = badges.map((sb) => ({
      badgeType: sb.badge.tier,
      badgeName: sb.badge.name,
      description: sb.badge.description,
      classId: sb.class_subject?.class_id || null,
      classSubjectId: sb.class_subject_id,
      awardedAt: sb.earned_at
    }));

    return NextResponse.json(formattedBadges);
  } catch (error) {
    logger.error({ err: error }, 'Error fetching student badges');
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
