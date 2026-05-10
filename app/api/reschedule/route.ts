import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma"
import { getAuthUserUniversal } from "@/lib/auth/mobile-auth"

export async function POST(req: NextRequest) {
  try {
    // Authenticate user (supports both web session and mobile Bearer token)
    const session = await getAuthUserUniversal(req)
    if (!session?.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { revisionId, newDate } = await req.json()

    // Validate required fields
    if (!revisionId || !newDate) {
      return NextResponse.json(
        { success: false, message: "revisionId and newDate are required." },
        { status: 400 }
      )
    }

    // Use server date to prevent client manipulation
    const serverToday = new Date().toISOString().split("T")[0]
    if (newDate < serverToday) {
      return NextResponse.json(
        { success: false, message: "You cannot reschedule to past dates." },
        { status: 400 }
      )
    }

    const id = typeof revisionId === "string" ? parseInt(revisionId, 10) : revisionId
    if (isNaN(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid revision ID." },
        { status: 400 }
      )
    }

    const task = await prisma.studentTopicRevision.findUnique({
      where: { id },
    })

    if (!task) {
      return NextResponse.json(
        { success: false, message: "Task not found." },
        { status: 404 }
      )
    }

    // Verify ownership - users can only reschedule their own revisions
    if (task.student_id !== session.userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    // Normalize old date to YYYY-MM-DD string for comparison
    const oldDateStr = new Date(task.next_revision_at).toISOString().split("T")[0]

    if (newDate === oldDateStr) {
      return NextResponse.json(
        { success: false, message: "Reschedule date is the same as the current scheduled date." },
        { status: 400 }
      )
    }

    const isPrepone = newDate < oldDateStr

    if (isPrepone) {
      await prisma.studentTopicRevision.update({
        where: { id },
        data: {
          next_revision_at: new Date(newDate),
        },
      })

      return NextResponse.json({ success: true, type: "prepone" })
    }

    // Postpone logic
    const newDateObj = new Date(newDate)

    if (task.postponed_counter === 1) {
      const scheduledDate = new Date(task.next_revision_at);
      const today = new Date();
      // Use the later of scheduled date or today to ensure fair window
      const baseDate = scheduledDate > today ? scheduledDate : today;
      const deadline = new Date(baseDate.getTime() + 30 * 24 * 60 * 60 * 1000);

      if (newDateObj > deadline) {
        return NextResponse.json(
          { success: false, message: `For your 2nd reschedule attempt, the new date must be within 30 days (before ${deadline.toISOString().split("T")[0]}).` },
          { status: 400 }
        )
      }
    } else if (task.postponed_counter === 2) {
      const scheduledDate = new Date(task.next_revision_at);
      const today = new Date();
      // Use the later of scheduled date or today to ensure fair window
      const baseDate = scheduledDate > today ? scheduledDate : today;
      const deadline = new Date(baseDate.getTime() + 7 * 24 * 60 * 60 * 1000);

      if (newDateObj > deadline) {
        return NextResponse.json(
          { success: false, message: `For your 3rd reschedule attempt, the new date must be within 7 days (before ${deadline.toISOString().split("T")[0]}).` },
          { status: 400 }
        )
      }
    } else if (task.postponed_counter >= 3) {
      return NextResponse.json(
        { success: false, message: "Maximum 3 reschedules allowed. You must complete this revision to reset the counter." },
        { status: 400 }
      )
    }

    await prisma.studentTopicRevision.update({
      where: { id },
      data: {
        next_revision_at: newDateObj,
        postponed_counter: task.postponed_counter + 1,
      },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Internal server error" },
      { status: 500 }
    )
  }
}
