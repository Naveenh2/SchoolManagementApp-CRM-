"use client";

import { Target, Trophy, Zap, Info } from "lucide-react";

import { useCallback, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ReaderPane } from "@/components/book/ReaderPane";
import RevisionClient from "@/components/student/learn/learning/panels/RevisionClient";
import { TopicNavigator } from "@/components/student/learn/learning/TopicNavigator";
import { TopicFeedbackWidget } from "@/components/feedback/TopicFeedbackWidget";
import QuizFlow from "@/features/question-cards/components/question/QuizFlow";

type Page = {
  id: number;
  page_order: number | null;
  is_published?: boolean;
};

type Props = {
  topicId: number;
  pages: Page[];
  /** Published page IDs with `revision_completed` (current revision pass; StudentPageProgress). */
  completedPageIds?: number[];
  enableHighlights: boolean;
  isTopicCompleted: boolean;
  hasQuiz: boolean;
  studentId: number;
  initialRevision: {
    current_interval_in_days?: number;
    next_revision_at?: Date | null;
    postponed_counter?: number;
  } | null;
  /** Same-day work evidence for this topic (revision page / quiz); drives scheduler UI vs DB counter. */
  workEvidenceToday: boolean;
  /** Changes when revision page completions change (triggers client sync after router.refresh). */
  revisionProgressKey: string;
  prevTopic: { id: number; title: string } | null;
  nextTopic: { id: number; title: string } | null;
};

/** 
 * A premium invitation card for the quiz challenge.
 * Uses high-contrast gradients and metadata highlights to encourage user participation.
 */
function QuizStartCard({ onStart }: { onStart: () => void }) {
  return (
    <div className="max-w-xl w-full mx-auto bg-card border border-border rounded-2xl p-6 shadow-sm border-b-5 animate-in fade-in slide-in-from-bottom-2 duration-300 mt-6">
      <div className="flex flex-col items-center justify-center text-center">
        <div className="mb-4">
          <Trophy size={48} className="text-primary" />
        </div>
        
        <h2 className="text-2xl font-bold text-foreground mb-2">Mastery Challenge</h2>
        <p className="text-sm text-muted-foreground mb-6 max-w-sm">
          Finalize your understanding of this topic with a quick quiz. 
          Score at least 50% to pass, earn XP, and unlock the topic revision schedule.
        </p>
        
        <div className="flex items-center justify-center gap-6 mb-6 text-sm font-semibold text-muted-foreground">
            <div className="flex items-center gap-2">
              <Target size={16} className="text-primary" />
              <span>10 Questions</span>
            </div>
            <div className="flex items-center gap-2">
              <Zap size={16} className="text-yellow-500" />
              <span>~10 XP</span>
            </div>
        </div>

        <div className="flex items-center justify-center gap-1.5 mb-8 text-xs text-muted-foreground font-medium">
          <Info size={14} />
          <span>XP awarded up to 3 times per topic</span>
        </div>

        <button
          onClick={onStart}
          className="w-full sm:w-auto min-w-[200px] px-6 py-3 bg-primary text-primary-foreground text-base font-semibold rounded-lg border-b-4 border-b-primary-border cursor-pointer active:translate-y-1 active:transition-transform active:duration-75 transition-all"
        >
          Start Quiz
        </button>
      </div>
    </div>
  );
}


export function LearnCenterPanel({
  topicId,
  pages,
  completedPageIds = [],
  enableHighlights,
  isTopicCompleted,
  hasQuiz,
  studentId,
  initialRevision,
  workEvidenceToday,
  revisionProgressKey,
  prevTopic,
  nextTopic,
}: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const [quizStarted, setQuizStarted] = useState(false);

  const switchToCommentsTab = useCallback(
    (pageId: number, pos: number) => {
      if (!pathname) return;
      const url = new URL(pathname, window.location.origin);
      url.searchParams.set("tab", "discussion");
      url.searchParams.set("scrollTo", `${pageId}-${pos}`);
      router.replace(url.pathname + url.search);
    },
    [router, pathname],
  );

  return (
    <>
      <ReaderPane
        topicId={topicId}
        pages={pages}
        completedPageIds={completedPageIds}
        enableHighlights={enableHighlights}
        isStudent
        showCompletionButton
        isRevision={isTopicCompleted}
        onCommentClick={switchToCommentsTab}
      />
      {hasQuiz && (
        <div className="mt-12 w-full flex justify-center items-center min-h-[200px]">
          {quizStarted ? (
            <div className="w-full">
              <QuizFlow
                topicIds={[topicId]}
                studentId={studentId}
                limit={10}
                questionTypes={["MCQ", "MSQ", "TRUE_FALSE"]}
                onQuit={() => setQuizStarted(false)}
              />
            </div>
          ) : (
            <QuizStartCard onStart={() => setQuizStarted(true)} />
          )}
        </div>
      )}
      {isTopicCompleted && (
        <RevisionClient
          key={`${topicId}-${revisionProgressKey}-${initialRevision?.next_revision_at ?? ""}-${initialRevision?.postponed_counter ?? 0}-${workEvidenceToday}`}
          topicId={topicId}
          initialInterval={initialRevision?.current_interval_in_days}
          initialNextRevisionAt={initialRevision?.next_revision_at}
          initialPostponedCounter={initialRevision?.postponed_counter}
          initialWorkEvidenceToday={workEvidenceToday}
        />
      )}
      <TopicNavigator prevTopic={prevTopic} nextTopic={nextTopic} />
      <TopicFeedbackWidget topicId={topicId} />
    </>
  );
}
