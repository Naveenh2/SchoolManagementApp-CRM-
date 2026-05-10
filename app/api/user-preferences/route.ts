import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth/auth";

export async function GET() {
  const session = await getAuthUser();
  if (!session || !session.userId) {
    return NextResponse.json({ fontSize: 16, lineHeight: 1.5 });
  }

  try {
    const prefs = await prisma.userPreference.findUnique({
      where: { userId: session.userId },
    });

    if (!prefs) {
      return NextResponse.json({ fontSize: 16, lineHeight: 1.5 });
    }

    return NextResponse.json({
      fontSize: prefs.fontSize,
      lineHeight: prefs.lineHeight,
    });
  } catch (e) {
    console.error("Failed to load user preferences:", e);
    return NextResponse.json({ fontSize: 16, lineHeight: 1.5 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getAuthUser();
    if (!session || !session.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { fontSize, lineHeight } = await req.json();

    await prisma.userPreference.upsert({
      where: { userId: session.userId },
      update: { fontSize, lineHeight },
      create: {
        userId: session.userId,
        fontSize: fontSize || 16,
        lineHeight: lineHeight || 1.5,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to save user preferences:", error);
    return NextResponse.json({ error: "Failed to save preferences" }, { status: 500 });
  }
}

