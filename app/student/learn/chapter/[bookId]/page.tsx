import Link from "next/link";
import { redirect } from "next/navigation";
import { getRequiredAuthUser } from "@/lib/auth";
import { Breadcrumb } from "@/components/ui/core-breadcrumb";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faComments,
  faClone,
  faNoteSticky,
  faHighlighter,
  faMessage,
} from "@fortawesome/free-solid-svg-icons";
import { getCachedBookCurriculum } from "@/lib/query/learning";
import {
  EMPTY_TOPIC_PROGRESS_SNAPSHOT,
  fetchTopicProgressSnapshotsForTopics,
  isTopicFullyCompleted,
  topicDisplayProgressFromSnapshot,
} from "@/lib/learning/topic-display-progress";
import { getCachedBookWithProgress } from "@/lib/students/chapter";
import { ChapterAccordion } from "@/components/student/learn/chapter/ChapterAccordion";
import { LeaderboardSidebar } from "@/components/student/learn/chapter/LeaderboardSidebar";

export default async function SyllabusBookPage({
  params,
}: {
  params: Promise<{ bookId: string }>;
}) {
  const session = await getRequiredAuthUser();
  const { bookId: bookIdStr } = await params;
  const bookId = parseInt(bookIdStr, 10);
  if (isNaN(bookId)) redirect("/student/learn/chapter");

  const data = await getCachedBookWithProgress(bookId, session.userId, session.schoolId);

  if (!data) return <div className="p-8">Book not found.</div>;

  const { book } = data;

  const dbChapters = await getCachedBookCurriculum(book.id);
  const bookTopicIds = dbChapters.flatMap((ch: { topics: { id: number }[] }) =>
    ch.topics.map((t: { id: number }) => t.id),
  );
  const snapshotByTopic = await fetchTopicProgressSnapshotsForTopics(
    bookTopicIds,
    session.userId,
  );

  const totalChapters = dbChapters.length;
  let completedChapters = 0;

  const enrichedChapters = dbChapters.map((ch: { topics: any[] }) => {
    let completedTopics = 0;
    const enrichedTopics = ch.topics.map((t: { id: number }) => {
      const snapshot = snapshotByTopic.get(t.id) ?? EMPTY_TOPIC_PROGRESS_SNAPSHOT;
      const { progressPercent, progressStatus } = topicDisplayProgressFromSnapshot(snapshot);
      if (isTopicFullyCompleted(snapshot)) completedTopics++;

      return {
        ...t,
        progressStatus,
        progressPercent,
      };
    });

    if (enrichedTopics.length > 0 && completedTopics === enrichedTopics.length) {
      completedChapters++;
    }

    return { ...ch, topics: enrichedTopics };
  });

  const overallProgress =
    totalChapters > 0 ? Math.round((completedChapters / totalChapters) * 100) : 0;

  const nextChapter = enrichedChapters[0];
  const nextTopic = nextChapter?.topics[0];
  const nextTopicProgress = nextTopic?.progressPercent ?? 0;
  const nextTopicCta =
    nextTopic?.progressStatus === "completed"
      ? "Revise"
      : nextTopic?.progressStatus === "not_started"
        ? "Start"
        : "Continue";

  const activityTabs = [
    { icon: faComments, label: "Chats", tab: "chat" },
    { icon: faClone, label: "Flashcard sets", tab: "flashcards" },
    { icon: faNoteSticky, label: "Notes", tab: "notes" },
    { icon: faHighlighter, label: "Highlights", tab: "notes" },
    { icon: faMessage, label: "Comments", tab: "discussion" },
  ] as const;

  return (
    <div className="flex h-full min-h-0 w-full min-w-0 flex-col overflow-x-hidden overflow-y-auto py-6 sm:py-8 px-4 sm:px-6 lg:pl-6 lg:pr-8">
      <div className="mb-5 sm:mb-6 flex items-center gap-2 text-sm min-w-0">
        <div className="min-w-0 flex-1 overflow-x-auto pb-1 scrollbar-none [-webkit-overflow-scrolling:touch]">
          <Breadcrumb
            crumbs={[
              { label: "My Books", href: "/student/learn/subject" },
              { label: book.title, href: "#" },
            ]}
          />
        </div>
      </div>

      <div className="bg-secondary rounded-2xl p-4 sm:p-6 border border-border flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between mb-6 sm:mb-8 relative overflow-hidden">
        <div className="flex items-start sm:items-center gap-4 sm:gap-6 min-w-0">
          <div className="w-20 h-28 sm:w-24 sm:h-32 bg-muted rounded-md shadow-sm border border-border flex items-center justify-center overflow-hidden shrink-0">
            <div className="text-secondary-foreground font-bold text-base sm:text-lg p-3 sm:p-4 text-center leading-tight line-clamp-4">
              {book.title}
            </div>
          </div>
          <div className="flex min-w-0 flex-1 flex-col">
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-foreground mb-2 wrap-break-word">
              {book.title}
            </h1>
            <p className="text-muted-foreground font-medium text-xs sm:text-sm leading-snug">
              {book.class_subject.subject.name} Core • {completedChapters}/{totalChapters} Chapters
              Completed
            </p>
          </div>
        </div>

        <div className="flex w-full shrink-0 items-center justify-between gap-4 border-t border-border/60 bg-card/40 pt-4 sm:w-auto sm:rounded-xl sm:border sm:border-border sm:bg-card/60 sm:p-4 sm:backdrop-blur-sm">
          <div className="relative w-16 h-16 flex items-center justify-center">
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
              <path
                className="text-muted"
                strokeWidth="3"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
              <path
                className="text-success transition-all duration-1000 ease-out"
                strokeDasharray={`${overallProgress}, 100`}
                strokeWidth="3"
                strokeLinecap="round"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
            </svg>
            <span className="absolute text-sm font-bold text-foreground">{overallProgress}</span>
          </div>
          <div className="text-xs font-bold text-muted-foreground leading-tight">
            {completedChapters}/{totalChapters}
            <br />
            chapters
          </div>
        </div>
      </div>
      <div className="flex flex-col gap-8 lg:flex-row lg:gap-10 items-stretch lg:items-start">
        <div className="flex-1 min-w-0 flex flex-col">
          <div className="mb-6 sm:mb-8">
            <h2 className="text-base font-bold text-foreground mb-3">Activity</h2>
            <div className="-mx-1 flex items-center gap-2 sm:gap-3 overflow-x-auto px-1 pb-2 scrollbar-none [-webkit-overflow-scrolling:touch]">
              {activityTabs.map((act) => (
                <Link
                  key={act.label}
                  href={`/student/learn/learning/${nextTopic?.id ?? 1}?tab=${act.tab}`}
                  className="flex shrink-0 items-center gap-2 bg-card border border-border px-3 py-2 sm:px-4 rounded-full whitespace-nowrap hover:bg-muted transition-colors shadow-sm touch-manipulation"
                >
                  <FontAwesomeIcon icon={act.icon} className="w-3.5 h-3.5 text-muted-foreground" />
                  <span className="text-sm font-semibold text-foreground">{act.label}</span>
                </Link>
              ))}
            </div>
          </div>

          <div className="mb-6 sm:mb-8">
            <h2 className="text-base font-bold text-foreground mb-3">Today&apos;s Actions</h2>
            <div className="bg-card rounded-2xl p-4 sm:p-5 border-2  border-b-4 border-primary shadow-md shadow-primary/10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between relative overflow-hidden">
              <div className="flex min-w-0 flex-1 items-start gap-4 pl-2 sm:gap-5">
                <div className="w-12 h-12 sm:w-14 sm:h-14 shrink-0 bg-muted rounded-xl border border-border flex items-center justify-center text-2xl sm:text-3xl">
                  🌍
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] sm:text-xs font-bold text-muted-foreground uppercase tracking-widest mb-1 truncate">
                    {nextChapter?.title ?? "Up Next"}
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-foreground mb-2 wrap-break-word">
                    {nextTopic?.title ?? "Start Learning"}
                  </h3>
                  <div className="flex min-w-0 items-center gap-3 text-xs font-semibold text-muted-foreground">
                    <div className="min-w-0 flex-1 max-w-40 sm:max-w-none h-1.5 bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full bg-success rounded-full transition-all duration-500"
                        style={{ width: `${nextTopicProgress}%` }}
                      />
                    </div>
                    {Math.round(nextTopicProgress)}%
                  </div>
                </div>
              </div>
              <a
                href={`/student/learn/learning/${nextTopic?.id ?? 1}`}
                className="bg-primary hover:bg-primary/90 text-primary-foreground w-full sm:w-auto justify-center px-6 py-3 sm:py-2.5 rounded-xl font-bold shadow-sm transition-colors cursor-pointer inline-flex items-center gap-2 touch-manipulation shrink-0"
              >
                {nextTopicCta}
              </a>
            </div>
          </div>

          <div className="mb-8 sm:mb-12 sm:flex sm:gap-6">
            <div className="flex flex-col gap-3 w-full">
              <h2 className="text-base font-bold text-foreground">Chapters</h2>
              {enrichedChapters.map((chapter: { id: number; title: string; topics: any[] }) => (
                <ChapterAccordion key={chapter.id} chapter={chapter} />
              ))}
            </div>
            <div className="lg:w-auto lg:max-w-[20rem] lg:shrink-0">
              <LeaderboardSidebar classSubjectId={book.class_subject_id} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
