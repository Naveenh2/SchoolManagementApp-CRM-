import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBolt, faChevronLeft, faExclamationCircle } from "@fortawesome/free-solid-svg-icons";
import { faStar as faStarSolid } from "@fortawesome/free-solid-svg-icons";
import { Button } from "@/components/ui/core-button";
import { Progress } from "@/components/ui/core-progress";
import { Badge } from "@/components/ui/core-badge";
import { Breadcrumb } from "@/components/ui/core-breadcrumb";
import { LeftPanel } from "@/components/student/learn/learning/panels/LeftPanel";
import {
  RightContentPanel,
  type RightPanelTab,
} from "@/components/student/learn/learning/panels/RightContentPanel";
import { LearningLayoutClient } from "@/components/student/learn/learning/LearningLayoutClient";
import { LearnCenterPanel } from "@/components/student/learn/learning/LearnCenterPanel";
import { redirect } from "next/navigation";
import { getRequiredAuthUser, ROLES } from "@/lib/auth";
import { getCachedTopicContext, getCachedBookCurriculum } from "@/lib/query/learning";
import { getStudentXpAndStreak } from "@/features/student/actions/student.action";
import {
  getTopicCompletionStatus,
  getTopicRevisionAction,
} from "@/features/learning/actions/scheduleRevision.action";
import { hasTopicWorkEvidenceToday } from "@/lib/learning/revision-xp-evidence";
import {
  EMPTY_TOPIC_PROGRESS_SNAPSHOT,
  computeTopicDisplayPercent,
  fetchTopicProgressSnapshotsForTopics,
  needsAttentionForTopic,
  topicDisplayProgressFromSnapshot,
} from "@/lib/learning/topic-display-progress";
import { prisma } from "@/lib/prisma";

type PageProps = {
  params: Promise<{ topicId: string }>;
  searchParams: Promise<{ tab?: string; scrollTo?: string; revision?: string }>;
};

export const dynamic = "force-dynamic";

export default async function Home({ params, searchParams }: PageProps) {
  const resolvedParams = await searchParams;
  const resolvedRouteParams = await params;
  const activeTab = (resolvedParams?.tab || "chat") as RightPanelTab;
  const scrollTo = resolvedParams?.scrollTo ?? undefined;
  const urlTopicId = parseInt(resolvedRouteParams.topicId, 10);

  if (isNaN(urlTopicId)) {
    redirect("/student");
  }

  const session = await getRequiredAuthUser();

  if (resolvedParams?.revision === "true" && session.role === ROLES.STUDENT) {
    await prisma.studentPageProgress.updateMany({
      where: {
        student_id: session.userId,
        page: { topic_id: urlTopicId },
      },
      data: {
        revision_completed: false,
        revision_completed_at: null,
      },
    });
    redirect(`/student/learn/learning/${urlTopicId}`);
  }

  const activeTopic = await getCachedTopicContext(urlTopicId);

  if (!activeTopic)
    return (
      <div className="p-8 text-center text-muted-foreground font-medium text-lg">
        No content available. Please run `npx tsx prisma/seed.ts`.
      </div>
    );

  const activeBook = activeTopic.chapter.book;

  const dbChapters = await getCachedBookCurriculum(activeBook.id);
  const bookTopicIds = dbChapters.flatMap((ch: { topics: { id: number }[] }) =>
    ch.topics.map((t: { id: number }) => t.id),
  );

  const [
    { totalXp },
    isTopicCompleted,
    initialRevision,
    workEvidenceToday,
    snapshotByTopic,
    completedPageRows,
  ] = await Promise.all([
    getStudentXpAndStreak(session.userId),
    getTopicCompletionStatus(urlTopicId),
    getTopicRevisionAction(urlTopicId),
    hasTopicWorkEvidenceToday(session.userId, urlTopicId),
    fetchTopicProgressSnapshotsForTopics(bookTopicIds, session.userId),
    // Reader “revision completed” buttons (not subject progress; that uses is_completed).
    prisma.studentPageProgress.findMany({
      where: {
        student_id: session.userId,
        revision_completed: true,
        page: { topic_id: urlTopicId, is_published: true },
      },
      select: { page_id: true },
    }),
  ]);

  const completedPageIds = completedPageRows.map((r) => r.page_id);

  const topicProgressSnapshot = snapshotByTopic.get(urlTopicId) ?? EMPTY_TOPIC_PROGRESS_SNAPSHOT;
  const topicProgressPercent = computeTopicDisplayPercent(topicProgressSnapshot);
  const needsAttention = needsAttentionForTopic(topicProgressSnapshot);
  type CurriculumChapter = {
    id: number;
    title: string;
    icon_key?: string | null;
    topics: { id: number; title: string; icon_key?: string | null }[];
  };
  const mappedChapters = dbChapters.map((ch: CurriculumChapter) => ({
    id: ch.id,
    title: ch.title,
    icon_key: ch.icon_key,
    topics: ch.topics.map((t: { id: number; title: string; icon_key?: string | null }) => {
      const snapshot = snapshotByTopic.get(t.id) ?? EMPTY_TOPIC_PROGRESS_SNAPSHOT;
      const { progressPercent, progressStatus } = topicDisplayProgressFromSnapshot(snapshot);
      return {
        id: t.id,
        title: t.title,
        icon_key: t.icon_key,
        progress: progressStatus,
        progressPercent,
      };
    }),
  }));

  // Flatten all topics across chapters in book order for prev/next navigation
  const allTopicsFlat = mappedChapters.flatMap(
    (ch: { topics: { id: number; title: string }[] }) => ch.topics,
  );
  const currentTopicIndex = allTopicsFlat.findIndex((t: { id: number }) => t.id === activeTopic.id);
  const prevTopic = currentTopicIndex > 0 ? allTopicsFlat[currentTopicIndex - 1] : null;
  const nextTopic =
    currentTopicIndex < allTopicsFlat.length - 1 ? allTopicsFlat[currentTopicIndex + 1] : null;

  return (
    <div className="flex flex-col w-full h-full overflow-hidden text-foreground">
      <div className="shrink-0 px-4 sm:px-6 py-3 flex flex-col gap-3 md:flex-row md:items-start md:justify-between md:gap-4 border-b border-border bg-card">
        {/* Row 1 (mobile): back + title + star + XP | Desktop: back + breadcrumb + title row */}
        <div className="flex items-center gap-2 sm:gap-3 md:items-start md:gap-4 min-w-0 w-full md:w-auto">
          <div className="flex flex-col gap-2 min-w-0 flex-1 md:flex-initial md:max-w-none">
            <div className="hidden md:block">
              <Breadcrumb
                crumbs={[
                  { label: "My Books", href: "/student/learn/subject" },
                  { label: activeBook.title, href: `/student/learn/chapter/${activeBook.id}` },
                  { label: activeTopic.chapter.title, href: "#" },
                ]}
              />
            </div>

            {/* Mobile: single title line with ellipsis */}
            <div className="flex md:hidden items-center gap-2 min-w-0">
              <h1 className="text-base font-bold text-foreground tracking-tight truncate min-w-0 flex-1">
                {activeTopic.title}
              </h1>
              {needsAttention && (
                <>
                  <FontAwesomeIcon
                    icon={faStarSolid}
                    className="size-5 text-warning cursor-pointer hover:scale-110 transition-transform"
                  />
                  <Badge className="bg-warning text-foreground rounded-full px-3 py-0.5 gap-2 shadow-sm border-0 font-semibold tracking-wide h-6">
                    <FontAwesomeIcon icon={faExclamationCircle} className="size-3.5" />
                    Needs Attention
                  </Badge>
                </>
              )}
              <Button variant="default" size="sm" className="gap-1.5 shrink-0 px-2.5 h-9">
                <FontAwesomeIcon icon={faBolt} className="size-3" /> {totalXp} XP
              </Button>
            </div>

            {/* Desktop: title + star + badge */}
            <div className="hidden md:flex items-center gap-3">
              <h1 className="text-2xl font-bold text-foreground tracking-tight">
                {activeTopic.title}
              </h1>
              {needsAttention && (
                <>
                  <FontAwesomeIcon
                    icon={faStarSolid}
                    className="size-5 text-warning cursor-pointer hover:scale-110 transition-transform"
                  />
                  <Badge className="bg-warning text-foreground rounded-full px-3 py-0.5 gap-2 shadow-sm border-0 font-semibold tracking-wide h-6">
                    <FontAwesomeIcon icon={faExclamationCircle} className="size-3.5" />
                    Needs Attention
                  </Badge>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Row 2 (mobile): progress bar | Desktop: bar + XP */}
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:gap-6 md:shrink-0 md:mt-2 pl-11 sm:pl-13 md:pl-0 w-full md:w-auto">
          <div className="flex flex-col gap-2">
            <div className="hidden md:flex text-muted-foreground text-sm font-bold">Progress: {topicProgressPercent}%</div>
            <Progress
              value={topicProgressPercent}
              aria-label={`Topic progress ${topicProgressPercent} percent`}
              className="w-full md:w-24 min-w-0 h-2 md:h-3 bg-muted [&>div]:bg-success"
            />
          </div>
          <Button variant="default" size="lg" className="bg-blue-500 hover:bg-blue-600 text-white gap-2 hidden md:flex shrink-0 cursor-pointer">
            <FontAwesomeIcon icon={faBolt} className="size-3.5" /> {totalXp} XP
          </Button>
        </div>
      </div>

      <LearningLayoutClient
        leftPanel={<LeftPanel chapters={mappedChapters} activeTopicId={activeTopic.id} />}
        centerPanel={
          <LearnCenterPanel
            topicId={urlTopicId}
            pages={activeTopic.page}
            completedPageIds={completedPageIds}
            enableHighlights={session.role === ROLES.STUDENT}
            isTopicCompleted={isTopicCompleted}
            hasQuiz={activeTopic.hasQuiz}
            studentId={session.userId}
            initialRevision={initialRevision}
            workEvidenceToday={workEvidenceToday}
            revisionProgressKey={completedPageIds
              .slice()
              .sort((a, b) => a - b)
              .join(",")}
            prevTopic={prevTopic}
            nextTopic={nextTopic}
          />
        }
        rightContent={
          <RightContentPanel
            activeTab={activeTab}
            topicId={urlTopicId}
            topicTitle={activeTopic.title}
            scrollTo={scrollTo}
          />
        }
        activeToolsTab={activeTab}
      />
    </div>
  );
}
