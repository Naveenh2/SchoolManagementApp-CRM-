import { NextResponse } from "next/server";
import { uploadBookThumbnail } from "@/features/contentMetadata/actions";
import { logger } from "@/lib/logger";
import { auth } from "@/auth";
import { Role } from "@prisma/client";

export async function POST(request: Request) {
  const session = await auth();
  if (!session || session.user.role !== Role.superadmin && session.user.role !== Role.content_admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const formData = await request.formData() as unknown as FormData;
    const bookId = formData.get("bookId")?.toString();
    const previousUrl = formData.get("previousUrl")?.toString();

    if (!bookId) {
      return NextResponse.json({ error: "Book ID is required" }, { status: 400 });
    }

    const result = await uploadBookThumbnail(formData as FormData, bookId, previousUrl);

    if (!result.success) {
      logger.warn(`Book thumbnail upload failed: ${result.error}`);
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({ url: result.url });
  } catch (error) {
    logger.error(`Unexpected error in book thumbnail upload API: ${error}`);

    return NextResponse.json(
      { error: "Something went wrong while uploading the book thumbnail." },
      { status: 500 },
    );
  }
}
