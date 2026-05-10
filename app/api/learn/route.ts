import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { getMobileAuthUser } from "@/lib/auth/mobile-auth";
import { logger } from "@/lib/logger";
import {
  EMPTY_TOPIC_PROGRESS_SNAPSHOT,
  fetchTopicProgressSnapshotsForTopics,
  isTopicFullyCompleted,
  topicDisplayProgressFromSnapshot,
} from "@/lib/learning/topic-display-progress";
import {
  getCachedRecentTopics,
  getCachedActiveChapter,
  getCachedAssignedBooks,
} from "@/lib/students/dashboard";

export async function GET(req: NextRequest) {
  // Try web session auth first, then mobile JWT
  let authUser = await getAuthUser();
  if (!authUser) {
    authUser = await getMobileAuthUser(req);
  }
  if (!authUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: authUser.userId },
      select: { name: true },
    });

    const firstName = user?.name?.split(" ")[0] || "Student";

    const [recentTopics, activeChapterData, assignedBooksData] =
      await Promise.all([
        getCachedRecentTopics(authUser.userId, authUser.schoolId),
        getCachedActiveChapter(authUser.userId, authUser.schoolId),
        getCachedAssignedBooks(authUser.userId, authUser.schoolId),
      ]);

    // Collect all topic IDs for progress snapshots
    const subjectTopicIds = new Set<number>();
    for (const r of recentTopics) subjectTopicIds.add(r.topic_id);
    if (activeChapterData) {
      for (const t of activeChapterData.chapter.topics) subjectTopicIds.add(t.id);
    }
    for (const ucs of assignedBooksData.userClassSubjects) {
      for (const book of ucs.class_subject.books) {
        for (const ch of book.chapters) {
          for (const t of ch.topics) subjectTopicIds.add(t.id);
        }
      }
    }

    const snapshotByTopic = await fetchTopicProgressSnapshotsForTopics(
      [...subjectTopicIds],
      authUser.userId
    );

    // Format recent topics (Jump Back In)
    const jumpBackIn = recentTopics.map((progress, index) => {
      const icons = ["📱", "🧪", "🏛️"];
      const jumpSnap =
        snapshotByTopic.get(progress.topic_id) ??
        EMPTY_TOPIC_PROGRESS_SNAPSHOT;
      const { progressPercent } =
        topicDisplayProgressFromSnapshot(jumpSnap);

      return {
        topicId: progress.topic_id,
        subject:
          progress.topic.chapter.book.class_subject.subject.name.toUpperCase(),
        chapter: `CH ${progress.topic.chapter.order_no || progress.topic.chapter_id}`,
        title: progress.topic.title,
        progress: progressPercent,
        xp: 54,
        icon: icons[index % 3],
        variantIndex: index,
      };
    });

    // Format books for Keep Learning
    const keepLearningBooks = assignedBooksData.userClassSubjects.flatMap(
      (ucs) =>
        ucs.class_subject.books.map((book) => {
          const chapters = book.chapters.map((ch) => {
            const topicSnaps = ch.topics.map(
              (t) =>
                snapshotByTopic.get(t.id) ?? EMPTY_TOPIC_PROGRESS_SNAPSHOT
            );
            const completedCount = topicSnaps.filter((s) =>
              isTopicFullyCompleted(s)
            ).length;
            const completionPercent =
              ch.topics.length > 0
                ? (completedCount / ch.topics.length) * 100
                : 0;
            const isCompleted =
              completedCount === ch.topics.length && ch.topics.length > 0;

            const firstIncompleteTopic =
              ch.topics.find(
                (t) =>
                  !isTopicFullyCompleted(
                    snapshotByTopic.get(t.id) ??
                      EMPTY_TOPIC_PROGRESS_SNAPSHOT
                  )
              ) || ch.topics[0];

            return {
              id: ch.id,
              title: ch.title,
              order_no: ch.order_no || 0,
              completionPercent,
              isCompleted,
              isActive: activeChapterData?.chapter.id === ch.id,
              firstIncompleteTopicId: firstIncompleteTopic?.id || 0,
              firstTopicId: ch.topics[0]?.id || 0,
              totalTopics: ch.topics.length,
              completedTopics: completedCount,
            };
          });

          return {
            id: book.id,
            title: book.title,
            subjectName: ucs.class_subject.subject.name,
            chapters,
          };
        })
    );

    // Format books list (Books section)
    const books = assignedBooksData.userClassSubjects.flatMap((ucs) =>
      ucs.class_subject.books.map((book) => {
        const bookTopics = book.chapters.flatMap((c) => c.topics);
        const totalTopics = bookTopics.length;
        let completedTopics = 0;
        let lastSeenDate: Date | null = null;

        for (const t of bookTopics) {
          const snap =
            snapshotByTopic.get(t.id) ?? EMPTY_TOPIC_PROGRESS_SNAPSHOT;
          if (isTopicFullyCompleted(snap)) completedTopics++;
          const p = assignedBooksData.allProgress.find(
            (ap) => ap.topic_id === t.id
          );
          if (p) {
            if (
              !lastSeenDate ||
              (p.last_activity_at && p.last_activity_at > lastSeenDate)
            ) {
              lastSeenDate = p.last_activity_at;
            }
          }
        }

        const progress =
          totalTopics > 0
            ? Math.round((completedTopics / totalTopics) * 100)
            : 0;

        let lastSeenStr = "Started";
        if (lastSeenDate) {
          const diffTime = Math.abs(
            new Date().getTime() - new Date(lastSeenDate).getTime()
          );
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
          lastSeenStr = diffDays === 1 ? "1d ago" : `${diffDays}d ago`;
        }

        const status =
          progress < 20 &&
          lastSeenDate &&
          new Date().getTime() - new Date(lastSeenDate).getTime() >
            7 * 24 * 60 * 60 * 1000
            ? "AT RISK"
            : "ON TRACK";

        return {
          id: book.id,
          title: book.title,
          thumbnailUrl: book.thumbnail_url || "",
          progress,
          lastSeen: lastSeenStr,
          status,
          totalTopics,
          completedTopics,
        };
      })
    );

    return NextResponse.json({
      success: true,
      data: {
        firstName,
        jumpBackIn,
        keepLearningBooks,
        books,
        initialBookId: activeChapterData?.chapter.book.id,
      },
    });
  } catch (error) {
    logger.error({ err: error }, "[learn API] Error");
    return NextResponse.json(
      { success: false, error: "Server error" },
      { status: 500 }
    );
  }
}
