"use server";

import { revalidatePath, revalidateTag } from "next/cache";

import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { tryAwardTopicCompletionWhenAllPagesRead } from "@/lib/gamification/xpEngine";

export type MarkPageReadResult =
    | { success: true; isCompleted: boolean; completedAt: Date; topicCompletionXpAwarded: number }
    | { success: false; error: string };

export async function markPageReadAction(pageId: number): Promise<MarkPageReadResult> {
    const session = await getAuthUser();
    if (!session) return { success: false, error: "Unauthorized" };
    if (session.role !== "student") return { success: false, error: "Only students can mark pages as read" };

    // Look up the page to resolve class_subject_id
    const page = await prisma.page.findUnique({
        where: { id: pageId },
        include: {
            topic: {
                include: {
                    chapter: {
                        include: {
                            book: { select: { class_subject_id: true } }
                        }
                    }
                }
            }
        }
    });

    if (!page) return { success: false, error: "Page not found" };

    const classSubjectId = page.topic.chapter.book.class_subject_id;
    const now = new Date();

    const prior = await prisma.studentPageProgress.findUnique({
        where: {
            student_id_page_id: {
                student_id: session.userId,
                page_id: pageId,
            },
        },
        select: { is_completed: true },
    });
    const firstTimeComplete = !prior?.is_completed;

    const result = await prisma.studentPageProgress.upsert({
        where: {
            student_id_page_id: {
                student_id: session.userId,
                page_id: pageId,
            },
        },
        create: {
            student_id: session.userId,
            page_id: pageId,
            class_subject_id: classSubjectId,
            is_completed: true,
            completed_at: now,
            revision_completed: true,
            revision_completed_at: now,
        },
        update: {
            is_completed: true,
            completed_at: now,
            revision_completed: true,
            revision_completed_at: now,
        },
    });

    let topicCompletionXpAwarded = 0;
    if (firstTimeComplete) {
        // Page marks are progress only (topic %); topic-completion XP when all pages read.
        const { xp } = await tryAwardTopicCompletionWhenAllPagesRead({
            studentId: session.userId,
            topicId: page.topic_id,
            classSubjectId,
        });
        topicCompletionXpAwarded = xp;
        revalidatePath("/student/learn", "layout");
        revalidatePath("/student/leaderboard");
        revalidatePath("/student/learn/leaderboard");
        revalidateTag("student-progress", "max");
    }

    return {
        success: true,
        isCompleted: result.is_completed,
        completedAt: result.completed_at!,
        topicCompletionXpAwarded,
    };
}
