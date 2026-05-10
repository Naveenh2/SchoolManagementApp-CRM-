import { NextRequest, NextResponse } from "next/server";
import { getStudentAvatar } from "@/features/student/actions/student.action";
import { logger } from "@/lib/logger";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId");
    
    if (!userId) {
      return NextResponse.json({ error: "Missing userId" }, { status: 400 });
    }

    const studentData = await getStudentAvatar(parseInt(userId, 10));
    
    return NextResponse.json({
      avatar_id: studentData?.avatarId || null,
      name: studentData?.name || "Student",
      imageUrl: studentData?.avatarUrl || null
    });
  } catch (error) {
    logger.error({ err: error }, "Shop Selected Avatar API Error");
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
