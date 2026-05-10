import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { getMobileAuthUser } from "@/lib/auth/mobile-auth";
import { Role } from "@prisma/client";
import { processQuizResultCore } from "@/features/question-cards/actions/practice.actions";

/**
 * Handle quiz data sync via Beacon API or fallback fetch.
 * This route is specifically designed to be called during pagehide/visibilitychange.
 */
export async function POST(req: NextRequest) {
  try {
    // Try web session auth first, then mobile JWT
    let authUser = await getAuthUser();
    if (!authUser) {
      authUser = await getMobileAuthUser(req);
    }
    if (!authUser || authUser.role !== Role.student) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const body = await req.json();
    const { studentId, results, questionResults } = body;

    if (!results) {
      return new NextResponse("Missing required fields", { status: 400 });
    }

    const resolvedStudentId =
      typeof studentId === "number"
        ? studentId
        : Number(studentId ?? authUser.userId);

    if (!Number.isFinite(resolvedStudentId) || resolvedStudentId <= 0) {
      return new NextResponse("Invalid studentId", { status: 400 });
    }

    // Reuse the core logic from the server action
    await processQuizResultCore({
      studentId: resolvedStudentId,
      results,
      questionResults,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to sync beacon data:", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
