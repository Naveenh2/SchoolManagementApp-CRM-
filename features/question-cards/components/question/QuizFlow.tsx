"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import QuestionCard from "./QuestionCard";
import { getQuestionsByTopicIds } from "@/features/question-cards/actions/question.actions";
import { savePracticeSession } from "@/features/question-cards/actions/practice.actions";
import { saveQuizAccuracy } from "@/features/question-cards/actions/progress.actions";

import { shuffleArray } from "./utils/shuffleArray";
import JsonRenderer from "./JsonRendered";
import { X, Trophy, CheckCircle2, XCircle, RotateCcw, Sparkles } from "lucide-react";
import { showXpEarnedToast } from "@/components/gamification/showXpEarnedToast";
import { QuestionWithOptions } from "../../types/questions";
import { JSONContent } from "@tiptap/core";
import { QuizFlowSkeleton } from "./QuizFlowSkeleton";
import { QuestionType } from "@prisma/client";
import { logger } from "@/lib/logger";

type QuizStatus = "IDLE" | "IN_PROGRESS" | "FINISHED" | "SUBMITTED";

interface AnswerState {
  selectedIds: string[];
  isCorrect: boolean;
  submitted: boolean;
}

/** Controls which save action fires on quiz completion.
 * - 'PRACTICE': uses savePracticeSession (cumulative accuracy + WrongPool, no XP).
 * - 'TOPIC_LEARNING': uses saveQuizAccuracy (single-topic, XP-granting — wired post XP-branch merge).
 */
type QuizContext = "PRACTICE" | "TOPIC_LEARNING";

interface Props {
  context?: QuizContext;  // defaults to PRACTICE
  topicIds: number[];
  topicToClassSubjectMap?: Record<number, number>;
  limit: number;
  studentId: number; // pass from session/auth
  timerMode?: "none" | "per_question" | "total_session";
  timerValue?: number; // seconds
  onStatusChange?: (status: QuizStatus) => void;
  onQuit?: () => void;
  questionTypes: QuestionType[];
}

export default function QuizFlow({ context = "TOPIC_LEARNING", topicIds, topicToClassSubjectMap, limit, studentId, timerMode = "none", timerValue, onStatusChange, onQuit, questionTypes = ["MCQ"] }: Props) {
  const [questions, setQuestions] = useState<QuestionWithOptions[]>([]);
  const [loading, setLoading] = useState(true); const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<QuizStatus>("IDLE");
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, AnswerState>>({});
  const [direction, setDirection] = useState<"next" | "prev">("next");
  const [showExplanation, setShowExplanation] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  /** XP gained from the last successful server save (for celebration + toast). */
  const [lastQuizXpEarned, setLastQuizXpEarned] = useState(0);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);


  // ── Sync Refs for Beacon API (prevents closure staleness) ───────────────
  const answersRef = useRef(answers);
  const questionsRef = useRef(questions);
  const statusRef = useRef(status);
  const syncedRef = useRef(false);

  useEffect(() => {
    answersRef.current = answers;
    questionsRef.current = questions;
    statusRef.current = status;
  }, [answers, questions, status]);

  useEffect(() => {
    const handleSync = () => {
      // Only sync if we are in progress, have answers, AND haven't synced yet
      if (statusRef.current !== "IN_PROGRESS" || syncedRef.current) return;

      const resultsByTopic: Record<number, { correct: number; total: number }> = {};
      const questionResults: { questionId: string; topicId: number; isCorrect: boolean; isFromWrongPool: boolean }[] = [];

      topicIds.forEach(id => resultsByTopic[id] = { correct: 0, total: 0 });

      questionsRef.current.forEach((q) => {
        const answer = answersRef.current[q.id];
        if (answer && answer.submitted) {
          resultsByTopic[q.topic_id].total++;
          if (answer.isCorrect) resultsByTopic[q.topic_id].correct++;
          questionResults.push({
            questionId: q.id,
            topicId: q.topic_id,
            isCorrect: answer.isCorrect,
            isFromWrongPool: q.isFromWrongPool || false,
          });
        }
      });

      const results = Object.entries(resultsByTopic)
        .filter(([_, data]) => data.total > 0)
        .map(([id, data]) => ({
          topicId: parseInt(id),
          classSubjectId: topicToClassSubjectMap?.[parseInt(id)],
          correctCount: data.correct,
          totalCount: data.total,
        }));

      if (results.length === 0) return;

      syncedRef.current = true; // Mark as synced
      const blob = new Blob(
        [JSON.stringify({ studentId, results, questionResults })],
        { type: "application/json" }
      );
      navigator.sendBeacon("/api/practice/sync", blob);
    };

    window.addEventListener("pagehide", handleSync);

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") handleSync();
    };
    window.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.removeEventListener("pagehide", handleSync);
      window.removeEventListener("visibilitychange", handleVisibilityChange);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studentId, JSON.stringify(topicIds)]);

  // ── Fetch questions ──────────────────────────────────────────────────────
  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        setError(null); // Clear previous errors
        const data: QuestionWithOptions[] = await getQuestionsByTopicIds(topicIds, limit, studentId, questionTypes);
        if (!mounted) return;

        const shuffled = shuffleArray(data).map((q) => ({
          ...q,
          options: shuffleArray(q.options),
        }));
        const ids = shuffled.map((q) => q.id);

        setQuestions(shuffled);
        setLoading(false);
        setStatus("IN_PROGRESS");
      } catch (err) {
        if (mounted) {
          logger.error({ err }, "Failed to load questions");
          setError(err instanceof Error ? err.message : "Failed to load questions.");
          setLoading(false);
        }
      }
    }
    load();
    return () => { mounted = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(topicIds), JSON.stringify(questionTypes), limit, studentId]);

  // ── Navigation warning ───────────────────────────────────────────────────

  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const [pendingNavigation, setPendingNavigation] = useState<string | null>(null);

  useEffect(() => {
    // Intercept internal Next.js navigation (clicks on sidebar/topnav)
    const handleNavigationIntercept = (e: MouseEvent) => {
      // Find closest anchor tag
      const anchor = (e.target as HTMLElement).closest("a");
      if (anchor && anchor.href && anchor.href.startsWith(window.location.origin)) {
        if (status === "IN_PROGRESS") {
          e.preventDefault();
          e.stopPropagation();
          setPendingNavigation(anchor.href);
          setShowLeaveModal(true);
        } else {
          e.preventDefault();
          e.stopPropagation();
          // If finished, let them navigate natively (keeps SPA), but trigger onQuit
          // to reset the parent component state so the Setup screen reappears if they click "Practice" again.
          onQuit?.();
        }
      }
    };

    window.addEventListener("click", handleNavigationIntercept, true); // Capture phase to intercept early

    return () => {
      window.removeEventListener("click", handleNavigationIntercept, true);
    };
  }, [status, onQuit]);

  const handleConfirmLeave = async () => {
    // 1. Group results by topic
    const resultsByTopic: Record<number, { correct: number; total: number }> = {};
    const questionResults: { questionId: string; topicId: number; isCorrect: boolean; isFromWrongPool: boolean }[] = [];

    // Initialize buckets for all topics in this session
    topicIds.forEach(id => resultsByTopic[id] = { correct: 0, total: 0 });

    // Count answers per topic
    questions.forEach((q) => {
      const answer = answers[q.id];
      if (answer && answer.submitted) {
        resultsByTopic[q.topic_id].total++;
        if (answer.isCorrect) resultsByTopic[q.topic_id].correct++;

        questionResults.push({
          questionId: q.id,
          topicId: q.topic_id,
          isCorrect: answer.isCorrect,
          isFromWrongPool: q.isFromWrongPool || false,
        });
      }
    });

    const results = Object.entries(resultsByTopic)
      .filter(([_, data]) => data.total > 0)
      .map(([id, data]) => ({
        topicId: parseInt(id),
        correctCount: data.correct,
        totalCount: data.total, // For partial save, we only count what was attempted
      }));

    // 2. Partial save to DB (don't wait/block the UI)
    if (results.length > 0 && !syncedRef.current) {
      syncedRef.current = true; // Guard against beacon firing right after this
      if (context === "PRACTICE") {
        savePracticeSession({
          studentId,
          results,
          questionResults,
        }).catch((e) => logger.error("Failed to save partial progress:", e));
      } else {
        // TOPIC_LEARNING context: No Xp is granted here, if user abandons the session, 
        // the XP will be granted when the user completes the session.
        savePracticeSession({
          studentId,
          results,
          questionResults,
        }).catch((e) => logger.error("Failed to save partial progress:", e));
      }
    }

    // 3. Cleanup and Navigate
    if (pendingNavigation === "QUIT") {
      onQuit?.();
    } else if (pendingNavigation) {
      window.location.href = pendingNavigation;
    }
    setShowLeaveModal(false);
  };

  const handleStay = () => {
    setPendingNavigation(null);
    setShowLeaveModal(false);
  };

  useEffect(() => {
    onStatusChange?.(status);
  }, [status, onStatusChange]);

  // ── Reset explanation on question change ─────────────────────────────────
  useEffect(() => {
    setShowExplanation(false);
  }, [currentIndex]);

  const handleFresh = () => {
    setAnswers({});
    setCurrentIndex(0);
    setStatus("IN_PROGRESS");
    setError(null);
    setLastQuizXpEarned(0);
    setTimeLeft(null);
  };

  // ── Answer submit ─────────────────────────────────────────────────────────
  const handleAnswerSubmit = useCallback(
    (questionId: string, selectedIds: string[], isCorrect: boolean) => {
      setAnswers((prev) => ({
        ...prev,
        [questionId]: { selectedIds, isCorrect, submitted: true },
      }));
    },
    [],
  );

  // ── Timer Logic ───────────────────────────────────────────────────────────
  useEffect(() => {
    if (!timerMode || timerMode === "none" || !timerValue || status !== "IN_PROGRESS") {
      setTimeLeft(null);
      return;
    }

    if (timerMode === "total_session" && timeLeft === null) {
      setTimeLeft(timerValue);
    } else if (timerMode === "per_question") {
      const currentAnswer = questions[currentIndex] ? answers[questions[currentIndex].id] : undefined;
      // Only reset if the question hasn't been submitted yet
      if (!currentAnswer?.submitted) {
        setTimeLeft(timerValue);
      }
    }
  }, [timerMode, timerValue, status, currentIndex]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (status !== "IN_PROGRESS" || timeLeft === null) return;

    // Pause timer on per_question if the answer has been submitted and they are reviewing
    const currentAnswer = questions[currentIndex] ? answers[questions[currentIndex].id] : undefined;
    if (timerMode === "per_question" && currentAnswer?.submitted) {
      return;
    }

    if (timeLeft <= 0) {
      if (timerMode === "total_session") {
        handleFinish();
      } else if (timerMode === "per_question" && questions[currentIndex]) {
        if (!currentAnswer?.submitted) {
          handleAnswerSubmit(questions[currentIndex].id, [], false);
        }
      }
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev !== null ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft, status, timerMode, currentIndex, answers, questions, handleAnswerSubmit]); // eslint-disable-line react-hooks/exhaustive-deps

  const formatTime = (secs: number) => {
    const min = Math.floor(secs / 60);
    const s = secs % 60;
    return `${min}:${s.toString().padStart(2, "0")}`;
  };

  // ── Navigation ────────────────────────────────────────────────────────────
  const currentQuestion = questions[currentIndex];
  const currentAnswer = currentQuestion ? answers[currentQuestion.id] : undefined;
  const canGoNext = currentAnswer?.submitted;

  const handleNext = () => {
    if (!canGoNext) return;
    setDirection("next");
    if (currentIndex === questions.length - 1) {
      handleFinish();
      return;
    }
    setCurrentIndex((prev) => prev + 1);
    if (timerMode === "per_question") setTimeLeft(null); // Force timer reset for next question
  };

  const handlePrev = () => {
    if (currentIndex === 0) return;
    setDirection("prev");
    setCurrentIndex((prev) => prev - 1);
    if (timerMode === "per_question") setTimeLeft(null); // Force timer reset for previous question
  };

  // ── Finish & submit ────────────────────────────────────────────────────────
  const handleFinish = async () => {
    // If already successfully saved (e.g. reviewing completed quiz), just show results
    if (syncedRef.current) {
      setStatus("SUBMITTED");
      return;
    }

    setStatus("FINISHED");
    setError(null); // Clear previous errors

    // 1. Group results by topic for batch save
    const resultsByTopic: Record<number, { correct: number; total: number }> = {};
    const questionResults: { questionId: string; topicId: number; isCorrect: boolean; isFromWrongPool: boolean }[] = [];
    topicIds.forEach(id => resultsByTopic[id] = { correct: 0, total: 0 });

    questions.forEach((q) => {
      const answer = answers[q.id];
      if (answer && answer.submitted) {
        resultsByTopic[q.topic_id].total++;
        if (answer.isCorrect) resultsByTopic[q.topic_id].correct++;

        questionResults.push({
          questionId: q.id,
          topicId: q.topic_id,
          isCorrect: answer.isCorrect,
          isFromWrongPool: q.isFromWrongPool || false,
        });
      }
    });

    const results = Object.entries(resultsByTopic).map(([id, data]) => ({
      topicId: parseInt(id),
      correctCount: data.correct,
      totalCount: data.total,
    }));

    setSubmitting(true);
    let retries = 0;
    const maxRetries = 3;

    const attemptSave = async (): Promise<boolean> => {
      try {
        if (context === "PRACTICE") {
          await savePracticeSession({
            studentId,
            results,
            questionResults,
          });
        } else {
          // TOPIC_LEARNING context: Single-topic XP-granting session
          const totalCorrect = Object.values(answers).filter((a) => a.isCorrect).length;
          const result = await saveQuizAccuracy({
            studentId,
            topicId: topicIds[0],
            correctCount: totalCorrect,
            totalCount: questions.length,
          });
          const xp = result.xpEarned ?? 0;
          setLastQuizXpEarned(xp);
          if (xp > 0) {
            showXpEarnedToast(xp, "Quiz");
          }
        }
        return true;
      } catch (err) {
        retries++;
        const errorMessage = err instanceof Error ? err.message : "Failed to save quiz results";
        logger.error({ err }, `Failed to save accuracy (attempt ${retries}/${maxRetries})`);
        if (retries < maxRetries) {
          // Wait before retrying
          await new Promise((resolve) => setTimeout(resolve, 1000 * retries));
          return attemptSave();
        }
        // Set error on final failure
        setError(
          `Unable to save results: ${errorMessage}. Please check your connection and retry.`,
        );
        return false;
      }
    };

    const success = await attemptSave();
    if (success) {
      syncedRef.current = true; // Final success seal
      setStatus("SUBMITTED");
    } else {
      // Keep the FINISHED status but show error - user can retry
      logger.error("Unable to save quiz results after retries");
      setStatus("FINISHED");
    }
    setSubmitting(false);
  };

  // ── Restart / Quit ───────────────────────────────────────────────────────
  const handleRestart = () => {
    // Shuffle questions and options for fresh start
    const reshuffled = questions.map((q) => ({
      ...q,
      options: shuffleArray(q.options),
    }));
    setQuestions(reshuffled);

    // Reset all state
    setAnswers({});
    setCurrentIndex(0);
    syncedRef.current = false; // Reset success tracker for new attempt
    setStatus("IN_PROGRESS");
    setShowExplanation(false);
    setError(null);
    setLastQuizXpEarned(0);
    setTimeLeft(null); // Reset timer state
  };

  const handleQuit = () => {
    setPendingNavigation("QUIT");
    setShowLeaveModal(true);
  };

  // ─────────────────────────────────────────────────────────────────────────
  // Error Banner Component
  const ErrorBanner = () => (
    <div className="fixed top-4 left-1/2 transform -translate-x-1/2 z-50 w-full max-w-md px-4">
      <div className="rounded-lg border border-destructive/25 bg-destructive/10 p-4 shadow-lg animate-in slide-in-from-top duration-300">
        <div className="flex items-start gap-3">
          <XCircle size={20} className="mt-0.5 shrink-0 text-destructive" />
          <div className="flex-1">
            <p className="text-sm font-medium text-foreground">{error}</p>
          </div>
          <button
            type="button"
            onClick={() => setError(null)}
            className="shrink-0 text-destructive/70 transition-colors hover:text-destructive"
          >
            <X size={18} />
          </button>
        </div>
      </div>
    </div>
  );

  if (loading) return <QuizFlowSkeleton />;
  if (!questions.length) return <div>No questions available.</div>;

  // Finish screen (FINISHED or SUBMITTED)
  if (status === "FINISHED" || status === "SUBMITTED") {
    const correctCount = Object.values(answers).filter((a) => a.isCorrect).length;
    const incorrectCount = questions.length - correctCount;
    const percentage = Math.round((correctCount / questions.length) * 100);
    const showWrongAnswerHint = percentage >= 50 && incorrectCount > 0;

    return (
      <>
        {error && <ErrorBanner />}
        <div className="mx-auto w-full max-w-xl rounded-2xl border border-border border-b-5 bg-card p-6 shadow-sm animate-in fade-in duration-300">
          <motion.div
            key={status}
            className="flex items-center justify-center mb-6"
            initial={{ scale: 0.88, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 420, damping: 24 }}
          >
            <Trophy size={40} className="text-primary" />
          </motion.div>
          <h2 className="mb-1 text-center text-2xl font-bold text-foreground">Quiz Completed</h2>
          <p className="mb-6 text-center text-sm text-muted-foreground">
            {submitting
              ? "Saving your results..."
              : status === "SUBMITTED"
                ? "Results saved successfully ✓"
                : "Unable to save results to server — your progress is stored locally. Click Retry to save."}
          </p>

          {status === "SUBMITTED" && lastQuizXpEarned > 0 && (
            <div className="mb-6 flex items-center justify-center gap-2 rounded-xl border border-primary/20 bg-linear-to-br from-primary/10 to-card px-4 py-3 text-center shadow-sm">
              <Sparkles className="size-5 shrink-0 text-primary" aria-hidden />
              <p className="text-sm font-semibold text-foreground">
                You earned <span className="tabular-nums text-primary">{lastQuizXpEarned}</span>{" "}
                XP this quiz
              </p>
            </div>
          )}

          {/* Score Section — same as existing finish screen */}
          <div className="mb-6 rounded-lg border border-border bg-muted p-4 text-center">
            <div className="mb-2 text-4xl font-bold text-primary">{percentage}%</div>
            <p
              className={`mt-1 px-4 text-sm font-semibold ${percentage >= 50 ? "text-success" : "text-warning"}`}
            >
              {percentage >= 50
                ? "Topic Passed! You've unlocked XP and revision scheduling."
                : "Keep practicing! Score at least 50% to unlock the topic revision schedule."}
            </p>
            {showWrongAnswerHint && (
              <p className="mt-2 px-4 text-sm font-semibold text-amber-600 dark:text-amber-500">
                You still missed {incorrectCount} question{incorrectCount === 1 ? "" : "s"}. Use Review
                to go through them and improve.
              </p>
            )}
          </div>

          <div className="mb-6 grid grid-cols-2 gap-4">
            <div className="rounded-lg border-2 border-success/45 p-2 text-center">
              <CheckCircle2 size={16} className="mx-auto mb-1 text-success" />
              <p className="text-xl font-bold text-success">{correctCount}</p>
              <span className="text-xs text-muted-foreground">Correct</span>
            </div>
            <div className="rounded-lg border-2 border-destructive/40 p-2 text-center">
              <XCircle size={16} className="mx-auto mb-1 text-destructive" />
              <p className="text-xl font-bold text-destructive">{questions.length - correctCount}</p>
              <span className="text-xs text-muted-foreground">Incorrect</span>
            </div>
          </div>

          <div className="flex gap-3">
            {status === "SUBMITTED" ? (
              <>
                {context === "PRACTICE" ? (
                  <button
                    type="button"
                    onClick={() => onQuit?.()}
                    className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg border-b-4 border-b-primary-border bg-primary px-4 py-2 font-semibold text-primary-foreground transition-all active:translate-y-1 active:transition-transform active:duration-75"
                  >
                    <RotateCcw size={16} /> Back to Setup
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleRestart}
                    className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg border-b-4 border-b-primary-border bg-primary px-4 py-2 font-semibold text-primary-foreground transition-all active:translate-y-1 active:transition-transform active:duration-75"
                  >
                    <RotateCcw size={16} /> Retry
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setCurrentIndex(0);
                    setStatus("IN_PROGRESS");
                  }}
                  className="flex-1 cursor-pointer rounded-lg border-b-4 border-b-border bg-muted px-4 py-2 font-semibold text-muted-foreground transition-all active:translate-y-1 active:transition-transform active:duration-75"
                >
                  Review
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleFinish}
                  disabled={submitting}
                  className="flex-1 cursor-pointer rounded-lg border-b-4 border-b-primary-border bg-primary px-4 py-2 font-semibold text-primary-foreground transition-all disabled:pointer-events-none disabled:opacity-50 active:translate-y-1 active:transition-transform active:duration-75 disabled:active:translate-y-0"
                >
                  {submitting ? "Retrying..." : "Retry Save"}
                </button>
                <button
                  type="button"
                  onClick={() => onQuit?.()}
                  className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg border-b-4 border-b-border bg-muted px-4 py-2 font-semibold text-muted-foreground transition-all active:translate-y-1 active:transition-transform active:duration-75"
                >
                  <RotateCcw size={16} /> Back to Setup
                </button>
              </>
            )}
          </div>
        </div>
      </>
    );
  }

  // ── Main quiz UI ───────────────────────────────────────────────────────────
  return (
    <>
      {showLeaveModal && (
        <div className="fixed inset-0 z-100 flex items-center justify-center bg-foreground/50 p-4 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-sm animate-in zoom-in-95 rounded-2xl border border-border bg-card p-6 shadow-2xl duration-200">
            <div className="mb-4 flex items-center gap-3 text-warning">
              <div className="rounded-full bg-warning/15 p-2">
                <XCircle size={24} />
              </div>
              <h3 className="text-lg font-bold text-foreground">Abandon Session?</h3>
            </div>
            <p className="mb-6 text-sm leading-relaxed text-muted-foreground">
              Your progress in this session will be lost. Are you sure you want to leave?
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={handleStay}
                className="flex-1 cursor-pointer rounded-lg border-b-4 border-b-border bg-muted px-4 py-2 font-semibold text-muted-foreground transition-all active:translate-y-1 active:transition-transform active:duration-75"
              >
                Continue
              </button>
              <button
                type="button"
                onClick={handleConfirmLeave}
                className="flex-1 cursor-pointer rounded-lg border-b-4 border-b-destructive/80 bg-destructive px-4 py-2 font-semibold text-destructive-foreground transition-all active:translate-y-1 active:transition-transform active:duration-75"
              >
                Quit
              </button>
            </div>
          </div>
        </div>
      )}

      {error && <ErrorBanner />}
      <div className="relative w-full max-w-xl overflow-hidden py-2 px-1 mx-auto">
        <div className="w-full max-w-2xl flex justify-between items-center mb-4 px-4">
          <button
            type="button"
            onClick={handleQuit}
            className="flex items-center gap-1.5 text-sm font-bold text-muted-foreground transition-colors hover:text-destructive"
          >
            <X size={16} strokeWidth={3} /> Quit Session
          </button>
          <div className="flex items-center gap-3">
            {timeLeft !== null && (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-bold shadow-sm ${timeLeft <= 10
                  ? "animate-pulse border-destructive/30 bg-destructive/10 text-destructive"
                  : "border-border bg-card text-foreground"
                  }`}
              >
                ⏱ {formatTime(timeLeft)}
              </span>
            )}
            <span className="inline-block rounded-full bg-primary px-4 py-1 text-sm font-medium text-primary-foreground shadow-sm">
              {currentIndex + 1}/{questions.length}
            </span>
          </div>
        </div>
        <AnimatePresence mode="wait" custom={direction === "next" ? 1 : -1}>
          <motion.div
            key={currentQuestion.id}
            custom={direction === "next" ? 1 : -1}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{
              x: { type: "spring", stiffness: 400, damping: 35 },
              opacity: { duration: 0.2 },
            }}
            className="w-full"
          >
            <QuestionCard
              question={currentQuestion}
              savedAnswer={currentAnswer}
              onSubmitAnswer={handleAnswerSubmit}
              onShowExplanation={() => setShowExplanation(true)}
            />
          </motion.div>
        </AnimatePresence>

        <div className="mt-6 flex justify-between">
          <button
            type="button"
            onClick={handlePrev}
            disabled={currentIndex === 0}
            className="cursor-pointer rounded-lg border-b-4 border-b-border bg-muted px-4 py-2 font-medium text-muted-foreground transition-all disabled:pointer-events-none disabled:opacity-50 active:translate-y-1 active:transition-transform active:duration-75 disabled:active:translate-y-0"
          >
            Previous
          </button>
          <button
            type="button"
            onClick={handleNext}
            disabled={!canGoNext}
            className="cursor-pointer rounded-lg border-b-4 border-b-primary-border bg-primary px-4 py-2 text-primary-foreground transition-all disabled:pointer-events-none disabled:opacity-50 active:translate-y-1 active:transition-transform active:duration-75 disabled:active:translate-y-0"
          >
            {currentIndex === questions.length - 1 ? "Finish" : "Next"}
          </button>
        </div>

        {/* Explanation Modal */}
        {currentAnswer?.submitted && showExplanation && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/50 p-4">
            <div className="w-full max-w-lg animate-in fade-in rounded-2xl border border-border bg-card p-6 shadow-xl duration-300">
              <div className="mb-4 flex items-center justify-between">
                <h3
                  className={`text-lg font-semibold ${currentAnswer.isCorrect ? "text-success" : "text-destructive"}`}
                >
                  {currentAnswer.isCorrect ? "✓ Correct Answer!" : "✗ Wrong Answer"}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowExplanation(false)}
                  className="text-muted-foreground transition-all hover:text-foreground active:translate-y-1 active:transition-transform active:duration-75"
                >
                  <X size={24} />
                </button>
              </div>
              <div className="max-h-96 overflow-y-auto text-sm text-foreground [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:my-1">
                <JsonRenderer content={currentQuestion.explanation as JSONContent} />
              </div>
              <button
                type="button"
                onClick={() => setShowExplanation(false)}
                className="mt-4 w-full cursor-pointer rounded-lg border-b-4 border-b-primary-border bg-primary px-4 py-2 font-medium text-primary-foreground transition-all active:translate-y-1 active:transition-transform active:duration-75"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

// ── Animation Variants ──────────────────────────────────────────────────
const slideVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 50 : -50,
    opacity: 0,
    scale: 0.98,
  }),
  center: {
    zIndex: 1,
    x: 0,
    opacity: 1,
    scale: 1,
  },
  exit: (direction: number) => ({
    zIndex: 0,
    x: direction < 0 ? 50 : -50,
    opacity: 0,
    scale: 0.98,
  }),
};
