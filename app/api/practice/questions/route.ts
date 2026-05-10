import { NextRequest, NextResponse } from "next/server";
import { QuestionType, Role } from "@prisma/client";

import { getAuthUser } from "@/lib/auth";
import { getMobileAuthUser } from "@/lib/auth/mobile-auth";
import { getQuestionsByTopicIds } from "@/features/question-cards/actions/question.actions";

type QuestionsRequestBody = {
  topicIds?: number[];
  limit?: number;
  questionTypes?: QuestionType[];
  studentId?: number;
};

export async function POST(req: NextRequest) {
  try {
    let authUser = await getAuthUser();
    if (!authUser) {
      authUser = await getMobileAuthUser(req);
    }

    if (!authUser || authUser.role !== Role.student) {
      return NextResponse.json(
        { success: false, data: null, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = (await req.json()) as QuestionsRequestBody;
    const topicIds = Array.isArray(body.topicIds) ? body.topicIds : [];
    const limit = Number(body.limit ?? 0);

    if (!topicIds.length) {
      return NextResponse.json(
        { success: false, data: null, error: "topicIds must not be empty" },
        { status: 400 }
      );
    }

    if (!Number.isFinite(limit) || limit <= 0) {
      return NextResponse.json(
        { success: false, data: null, error: "limit must be greater than 0" },
        { status: 400 }
      );
    }

    const questionTypes =
      body.questionTypes && body.questionTypes.length > 0
        ? body.questionTypes
        : (["MCQ"] as QuestionType[]);
    const studentId =
      typeof body.studentId === "number" ? body.studentId : authUser.userId;

    const questions = await getQuestionsByTopicIds(
      topicIds,
      limit,
      studentId,
      questionTypes
    );

    return NextResponse.json({ success: true, data: questions });
  } catch (error) {
    console.error("[practice/questions] failed:", error);
    return NextResponse.json(
      { success: false, data: null, error: "Server error" },
      { status: 500 }
    );
  }
}
