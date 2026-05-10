import { JumpBackCard } from "@/components/student/learn/subject/JumpBackCard";
import { KeepLearningCard } from "@/components/student/learn/subject/KeepLearningCard";
import { SubjectCard } from "@/components/student/learn/subject/SubjectCard";
import { getRequiredAuthUser } from "@/lib/auth";
import {
  EMPTY_TOPIC_PROGRESS_SNAPSHOT,
  fetchTopicProgressSnapshotsForTopics,
  isTopicFullyCompleted,
  topicDisplayProgressFromSnapshot,
  TopicProgressSnapshot,
} from "@/lib/learning/topic-display-progress";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import {
  getCachedRecentTopics,
  getCachedActiveChapter,
  getCachedAssignedBooks,
  getCachedNextTopics,
} from "@/lib/students/dashboard";

import { Prisma } from "@prisma/client";

// Types derived from Prisma queries in getCachedAssignedBooks
type AssignedBooksData = {
  userClassSubjects: Prisma.UserClassSubjectGetPayload<{
    include: {
      class_subject: {
        include: {
          subject: true;
          books: {
            include: {
              chapters: {
                include: { topics: true };
              };
            };
          };
        };
      };
    };
  }>[];
  allProgress: Prisma.StudentTopicProgressGetPayload<object>[];
};

type UserClassSubject = AssignedBooksData["userClassSubjects"][number];
type Book = UserClassSubject["class_subject"]["books"][number];
type Chapter = Book["chapters"][number];
type Topic = Chapter["topics"][number];

function formatBooksForKeepLearning(
  assignedBooksData: AssignedBooksData,
  snapshotByTopic: Map<number, TopicProgressSnapshot>,
  activeChapterData: { chapter: Chapter } | null
) {
  return assignedBooksData.userClassSubjects.flatMap((ucs: UserClassSubject) =>
    ucs.class_subject.books.map((book: Book) => {
      const chapters = book.chapters.map((ch: Chapter) => {
        const topicSnaps = ch.topics.map((t: Topic) =>
          snapshotByTopic.get(t.id) ?? EMPTY_TOPIC_PROGRESS_SNAPSHOT
        );
        const completedCount = topicSnaps.filter((s: TopicProgressSnapshot) => isTopicFullyCompleted(s)).length;
        const completionPercent = ch.topics.length > 0 ? (completedCount / ch.topics.length) * 100 : 0;
        const isCompleted = completedCount === ch.topics.length && ch.topics.length > 0;

        // For the Continue button on the card
        const firstIncompleteTopic = ch.topics.find((t: Topic) =>
          !isTopicFullyCompleted(snapshotByTopic.get(t.id) ?? EMPTY_TOPIC_PROGRESS_SNAPSHOT)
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
          completedTopics: completedCount
        };
      });

      return {
        id: book.id,
        title: book.title,
        subjectName: ucs.class_subject.subject.name,
        chapters
      };
    })
  );
}

export default async function StudentDashboardPage() {
  const session = await getRequiredAuthUser();
  const user = await prisma.user.findUnique({
    where: { id: session.userId }
  });
  if (!user) redirect('/login');

  const firstName = user?.name?.split(' ')[0] || "Student";

  const [recentTopics, activeChapterData, assignedBooksData, nextTopicsRaw] = await Promise.all([
    getCachedRecentTopics(session.userId, session.schoolId),
    getCachedActiveChapter(session.userId, session.schoolId),
    getCachedAssignedBooks(session.userId, session.schoolId),
    getCachedNextTopics(session.userId, session.schoolId),
  ]);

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
  for (const p of nextTopicsRaw) subjectTopicIds.add(p.topic_id);

  const snapshotByTopic = await fetchTopicProgressSnapshotsForTopics(
    [...subjectTopicIds],
    session.userId,
  );

  return (
    <div className="flex h-full min-h-0 w-full flex-col gap-10 overflow-x-hidden overflow-y-auto py-8 pl-6 pr-8">

      <section>
        <h2 className="text-3xl font-extrabold text-muted-foreground mb-6">Jump Back In</h2>
        {recentTopics.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {recentTopics.map((progress, index) => {
              const icons = ["📱", "🧪", "🏛️"];
              const cIndex = index % 3;
              const jumpSnap = snapshotByTopic.get(progress.topic_id) ?? EMPTY_TOPIC_PROGRESS_SNAPSHOT;
              const { progressPercent: jumpPct } = topicDisplayProgressFromSnapshot(jumpSnap);

              return (
                <JumpBackCard
                  key={progress.topic_id}
                  subject={progress.topic.chapter.book.class_subject.subject.name.toUpperCase()}
                  chapter={`CH ${progress.topic.chapter.order_no || progress.topic.chapter_id}`}
                  title={progress.topic.title}
                  progress={jumpPct}
                  xp={54}
                  icon={<span className="text-2xl">{icons[cIndex]}</span>}
                  variantIndex={index}
                  topicId={progress.topic_id}
                />
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-border bg-muted p-12 text-center">
            <span className="mb-4 text-5xl">🚀</span>
            <h3 className="mb-2 text-xl font-bold text-foreground">No recent activity</h3>
            <p className="text-muted-foreground">
              Pick a book from below and start your learning journey to see quick links here.
            </p>
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-6 text-2xl font-bold text-foreground">Keep Learning, {firstName}</h2>
        {assignedBooksData.userClassSubjects.length > 0 ? (
          <KeepLearningCard
            books={formatBooksForKeepLearning(assignedBooksData, snapshotByTopic, activeChapterData)}
            initialBookId={activeChapterData?.chapter.book.id}
          />
        ) : (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-border bg-muted p-12 text-center">
            <span className="mb-4 text-5xl">📚</span>
            <h3 className="mb-2 text-xl font-bold text-foreground">Your learning path awaits</h3>
            <p className="text-muted-foreground">
              Jump into your first chapter and your curriculum progress will be tracked right here.
            </p>
          </div>
        )}
      </section>

      {assignedBooksData.userClassSubjects.length > 0 && (
        <section>
          <h2 className="mb-6 text-2xl font-bold text-foreground">Books</h2>
          <div className="flex flex-wrap gap-6">
            {assignedBooksData.userClassSubjects.flatMap(ucs =>
              ucs.class_subject.books.map(book => {
                const bookTopics = book.chapters.flatMap(c => c.topics);
                const totalTopics = bookTopics.length;
                let completedTopics = 0;
                let lastSeenDate: Date | null = null;

                for (const t of bookTopics) {
                  const snap = snapshotByTopic.get(t.id) ?? EMPTY_TOPIC_PROGRESS_SNAPSHOT;
                  if (isTopicFullyCompleted(snap)) completedTopics++;
                  const p = assignedBooksData.allProgress.find((ap) => ap.topic_id === t.id);
                  if (p) {
                    if (!lastSeenDate || (p.last_activity_at && p.last_activity_at > lastSeenDate)) {
                      lastSeenDate = p.last_activity_at;
                    }
                  }
                }

                const progress = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;

                let lastSeenStr = "Started";
                if (lastSeenDate) {
                  const diffTime = Math.abs(new Date().getTime() - new Date(lastSeenDate).getTime());
                  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                  lastSeenStr = diffDays === 1 ? '1d ago' : `${diffDays}d ago`;
                }

                return (
                  <SubjectCard
                    key={`book-${book.id}`}
                    title={book.title}
                    status={progress < 20 && lastSeenDate && (new Date().getTime() - new Date(lastSeenDate).getTime()) > (7 * 24 * 60 * 60 * 1000) ? "AT RISK" : "ON TRACK"}
                    progress={progress}
                    image={book.thumbnail_url || ""}
                    lastSeen={lastSeenStr}
                    href={`/student/learn/chapter/${book.id}`}
                  />
                );
              })
            )}
          </div>
        </section>
      )}
    </div>
  );
}