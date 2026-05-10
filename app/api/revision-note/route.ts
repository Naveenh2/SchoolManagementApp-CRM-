import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getRequiredAuthUser } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const session = await getRequiredAuthUser();

  const topicIdParam = req.nextUrl.searchParams.get("topic_id");
  const topicId = topicIdParam ? Number(topicIdParam) : NaN;

  if (!topicIdParam || Number.isNaN(topicId)) {
    return NextResponse.json(
      { error: "Invalid topic_id" },
      { status: 400 },
    );
  }

  const note = await prisma.studentRevisionNote.findFirst({
    where: {
      student_id: session.userId,
      topic_id: topicId,
    },
  });

  if (!note) {
    return NextResponse.json(null);
  }

  return NextResponse.json({
    content_json: note.content_json,
    content_text: note.content_text,
  });
}

export async function POST(req: NextRequest) {
  const session = await getRequiredAuthUser();
  const body = await req.json();

  const topicId = Number(body.topic_id);
  if (!topicId || Number.isNaN(topicId)) {
    return NextResponse.json(
      { error: "Invalid topic_id" },
      { status: 400 },
    );
  }

  const { content_json, content_text } = body;

  await prisma.studentRevisionNote.upsert({
    where: {
      student_id_topic_id: {
        student_id: session.userId,
        topic_id: topicId,
      },
    },
    update: {
      content_json,
      content_text,
    },
    create: {
      student_id: session.userId,
      topic_id: topicId,
      content_json,
      content_text,
    },
  });

  return NextResponse.json({ success: true });
}

