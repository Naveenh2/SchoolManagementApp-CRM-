"use client";

import { useState, useMemo, useCallback, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import QuizFlow from "@/features/question-cards/components/question/QuizFlow";
import {
  FlaskConical,
  GraduationCap,
  ChevronDown,
  BookOpen,
  Layers,
  FileText,
  X,
  CheckCheck,
} from "lucide-react";
import { PracticeSetupSkeleton } from "./PracticeSetupSkeleton";
import { QuestionType } from "@prisma/client";

type SessionMode = "PRACTICE" | "EXAM";

type Topic = {
  id: number;
  title: string;
  _count: { questions: number };
  questionCounts: Record<string, number>;
};

type Chapter = {
  id: number;
  title: string;
  topics: Topic[];
};

type Book = {
  id: number;
  title: string;
  class_subject_id: number;
  chapters: Chapter[];
};

interface PracticeSetupProps {
  books: Book[];
  studentId: number;
}

// ─── Reusable Multi-Select Dropdown ────────────────────────────────────────────

interface MultiSelectOption {
  id: number;
  label: string;
  meta?: string;
}

interface MultiSelectProps {
  label: string;
  icon: React.ReactNode;
  options: MultiSelectOption[];
  selected: number[];
  onChange: (selected: number[]) => void;
  placeholder?: string;
  disabled?: boolean;
  disabledReason?: string;
}

function MultiSelect({
  label,
  icon,
  options,
  selected,
  onChange,
  placeholder = "Select...",
  disabled = false,
  disabledReason,
}: MultiSelectProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const filtered = useMemo(
    () =>
      options.filter((o) =>
        o.label.toLowerCase().includes(search.toLowerCase())
      ),
    [options, search]
  );

  const toggleAll = () => {
    if (selected.length === options.length) {
      onChange([]);
    } else {
      onChange(options.map((o) => o.id));
    }
  };

  const toggle = (id: number) => {
    if (selected.includes(id)) {
      onChange(selected.filter((s) => s !== id));
    } else {
      onChange([...selected, id]);
    }
  };

  const allSelected = options.length > 0 && selected.length === options.length;

  const triggerText = () => {
    if (selected.length === 0) return placeholder;
    if (allSelected) return `All ${label === "Books" ? "Books" : label + "s"}`;
    if (selected.length === 1) {
      return options.find((o) => o.id === selected[0])?.label ?? placeholder;
    }
    return `${selected.length} ${label}s selected`;
  };

  return (
    <div className="flex flex-col gap-2">
      <Label className="font-bold text-foreground flex items-center gap-1.5">
        {icon}
        {label}
      </Label>
      <Popover open={open && !disabled} onOpenChange={(v) => !disabled && setOpen(v)}>
        <PopoverTrigger
          disabled={disabled}
          className={`
            relative w-full flex items-center justify-between gap-2 px-4 py-3 rounded-xl border-2 text-sm font-medium
            transition-all duration-200 text-left
            ${disabled
              ? "bg-muted border-border text-muted-foreground cursor-not-allowed"
              : open
                ? "border-primary bg-sidebar-accent/30 text-foreground ring-2 ring-ring/30 shadow-sm"
                : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:bg-sidebar-accent/50 shadow-sm"
            }
          `}
        >
          <span className="truncate flex-1">
            {disabled && disabledReason ? (
              <span className="text-muted-foreground italic">{disabledReason}</span>
            ) : (
              <span className={selected.length > 0 ? "text-foreground font-semibold" : "text-muted-foreground"}>
                {triggerText()}
              </span>
            )}
          </span>
          <div className="flex items-center gap-2 shrink-0">
            {selected.length > 0 && !disabled && (
              <span className="h-5 min-w-[20px] px-1.5 text-[10px] font-black bg-primary text-primary-foreground rounded-full inline-flex items-center justify-center">
                {selected.length}
              </span>
            )}
            <ChevronDown
              size={16}
              className={`text-muted-foreground transition-transform duration-200 ${open ? "rotate-180" : ""}`}
            />
          </div>
        </PopoverTrigger>

        <PopoverContent
          align="start"
          sideOffset={6}
          className="w-(--radix-popover-trigger-width) min-w-[220px] p-0 shadow-xl border border-border rounded-2xl overflow-hidden"
        >
          {/* Search */}
          <div className="p-3 border-b border-border">
            <input
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search ${label.toLowerCase()}...`}
              className="w-full text-sm rounded-lg border border-border px-3 py-2 focus:outline-none focus:ring-2 focus:ring-ring bg-muted placeholder:text-muted-foreground"
            />
          </div>

          {/* Select All */}
          {options.length > 1 && (
            <div className="px-3 py-2 border-b border-border">
              <button
                type="button"
                onClick={toggleAll}
                className="flex items-center gap-2 w-full text-sm font-bold text-primary hover:bg-sidebar-accent px-2 py-1.5 rounded-lg transition-colors"
              >
                <CheckCheck size={15} />
                {allSelected ? "Deselect All" : "Select All"}
              </button>
            </div>
          )}

          {/* Options List */}
          <div className="max-h-52 overflow-y-auto py-1.5">
            {filtered.length === 0 ? (
              <p className="text-center text-muted-foreground text-sm py-4">No results</p>
            ) : (
              filtered.map((option) => {
                const isChecked = selected.includes(option.id);
                return (
                  <div
                    key={option.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => toggle(option.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        toggle(option.id);
                      }
                    }}
                    className={`flex items-center gap-3 w-full px-4 py-2.5 text-sm transition-colors text-left cursor-pointer outline-none focus-visible:bg-sidebar-accent/50 ${isChecked ? "bg-sidebar-accent/60 text-primary" : "hover:bg-muted text-muted-foreground"
                      }`}
                  >
                    <Checkbox
                      checked={isChecked}
                      className="data-[state=checked]:bg-primary data-[state=checked]:border-primary pointer-events-none shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <span className="block font-semibold leading-snug">{option.label}</span>
                      {option.meta && (
                        <span className="block text-[11px] font-medium text-muted-foreground mt-0.5 truncate">
                          {option.meta}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </PopoverContent>
      </Popover>

      {/* Selected Badges */}
      {selected.length > 0 && selected.length <= 4 && !allSelected && (
        <div className="flex flex-wrap gap-1.5 mt-0.5">
          {selected.map((id) => {
            const opt = options.find((o) => o.id === id);
            if (!opt) return null;
            return (
              <span
                key={id}
                className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-bold bg-sidebar-accent text-primary border border-primary/15 rounded-full"
              >
                {opt.label}
                <button
                  type="button"
                  onClick={() => toggle(id)}
                  className="ml-0.5 hover:text-destructive transition-colors"
                >
                  <X size={10} />
                </button>
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── Main Component ─────────────────────────────────────────────────────────────

export function PracticeSetup({ books, studentId }: PracticeSetupProps) {
  const [selectedBookIds, setSelectedBookIds] = useState<number[]>([]);
  const [selectedChapterIds, setSelectedChapterIds] = useState<number[]>([]);
  const [selectedTopicIds, setSelectedTopicIds] = useState<number[]>([]);

  const [selectedQuestionTypes, setSelectedQuestionTypes] = useState<QuestionType[]>(["MCQ"]);
  const [sessionMode, setSessionMode] = useState<SessionMode>("PRACTICE");
  const [timerMode, setTimerMode] = useState<"none" | "per_question" | "total_session">("none");
  const [timerValue, setTimerValue] = useState<number>(0);
  const [questionCount, setQuestionCount] = useState<number>(5);
  const [showQuiz, setShowQuiz] = useState(false);
  const [_quizStatus, setQuizStatus] = useState<string>("IDLE");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // Wrap in requestAnimationFrame to avoid "setState in effect" lint error
    // while still ensuring hydration happens after the first paint.
    const frame = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  // ── Derived option lists ──────────────────────────────────────────────────

  const bookOptions = useMemo<MultiSelectOption[]>(
    () => books.map((b) => ({ id: b.id, label: b.title })),
    [books]
  );

  const chapterOptions = useMemo<MultiSelectOption[]>(() => {
    const selectedBooks = books.filter((b) => selectedBookIds.includes(b.id));
    return selectedBooks.flatMap((b) =>
      b.chapters.map((c) => ({ id: c.id, label: c.title, meta: b.title }))
    );
  }, [books, selectedBookIds]);

  const topicOptions = useMemo<MultiSelectOption[]>(() => {
    const selectedBooks = books.filter((b) => selectedBookIds.includes(b.id));
    const allChapters = selectedBooks.flatMap((b) => b.chapters);
    const relevantChapters = selectedChapterIds.length > 0
      ? allChapters.filter((c) => selectedChapterIds.includes(c.id))
      : allChapters;
    return relevantChapters.flatMap((c) =>
      c.topics.map((t) => ({
        id: t.id,
        label: t.title,
        meta: `${t._count.questions}q`,
      }))
    );
  }, [books, selectedBookIds, selectedChapterIds]);

  // ── When book selection changes, clear orphaned chapters & topics ─────────
  const handleBookChange = useCallback((ids: number[]) => {
    setSelectedBookIds(ids);
    const validChapterIds = books
      .filter((b) => ids.includes(b.id))
      .flatMap((b) => b.chapters.map((c) => c.id));
    setSelectedChapterIds((prev) => prev.filter((id) => validChapterIds.includes(id)));
    const validTopicIds = books
      .filter((b) => ids.includes(b.id))
      .flatMap((b) => b.chapters.flatMap((c) => c.topics.map((t) => t.id)));
    setSelectedTopicIds((prev) => prev.filter((id) => validTopicIds.includes(id)));
  }, [books]);

  // ── When chapter selection changes, clear orphaned topics ────────────────
  const handleChapterChange = useCallback((ids: number[]) => {
    setSelectedChapterIds(ids);
    const selectedBooks = books.filter((b) => selectedBookIds.includes(b.id));
    const allChapters = selectedBooks.flatMap((b) => b.chapters);
    const relevantChapters = ids.length > 0
      ? allChapters.filter((c) => ids.includes(c.id))
      : allChapters;
    const validTopicIds = relevantChapters.flatMap((c) => c.topics.map((t) => t.id));
    setSelectedTopicIds((prev) => prev.filter((id) => validTopicIds.includes(id)));
  }, [books, selectedBookIds]);

  // ── Compute the final set of topic IDs to practice ───────────────────────
  const finalTopicIds = useMemo<number[]>(() => {
    if (selectedTopicIds.length > 0) return selectedTopicIds;
    // If no explicit topics chosen, derive from chapter/book scope
    return topicOptions.map((t) => t.id);
  }, [selectedTopicIds, topicOptions]);

  // ── Max questions from selected topics ───────────────────────────────────
  const allTopicsMap = useMemo(() => {
    const map = new Map<number, Topic>();
    books.forEach((b) => b.chapters.forEach((c) => c.topics.forEach((t) => map.set(t.id, t))));
    return map;
  }, [books]);

  const maxQuestions = useMemo(() => {
    return finalTopicIds.reduce((sum, id) => {
      const t = allTopicsMap.get(id);
      if (!t) return sum;

      const topicSum = selectedQuestionTypes.reduce((acc, type) => {
        return acc + (t.questionCounts?.[type] || 0);
      }, 0);

      return sum + topicSum;
    }, 0);
  }, [finalTopicIds, allTopicsMap, selectedQuestionTypes]);

  // ── Auto-adjust questionCount when maxQuestions changes (Render-Phase Sync) ──
  // This avoids cascading renders and satisfies strict "setState in effect" rules.
  if (maxQuestions === 0 && questionCount !== 0) {
    setQuestionCount(0);
  } else if (questionCount > maxQuestions) {
    setQuestionCount(maxQuestions);
  } else if (questionCount === 0 && maxQuestions > 0) {
    setQuestionCount(Math.min(5, maxQuestions));
  }
  const minVal = maxQuestions > 0 ? 1 : 0;
  const range = maxQuestions - minVal;
  const sliderProgress = range > 0 ? ((questionCount - minVal) / range) * 100 : 0;

  const canStart =
    sessionMode === "PRACTICE" &&
    finalTopicIds.length > 0 &&
    maxQuestions > 0 &&
    questionCount > 0;

  const handleStart = () => {
    if (!canStart) return;
    setShowQuiz(true);
  };

  const topicToClassSubjectMap = useMemo(() => {
    const map: Record<number, number> = {};
    books.forEach((b) => {
      b.chapters.forEach((c) => {
        c.topics.forEach((t) => {
          map[t.id] = b.class_subject_id;
        });
      });
    });
    return map;
  }, [books]);


  // ─── Quiz View ────────────────────────────────────────────────────────────
  if (showQuiz) {
    return (
      <div className="flex flex-col items-center w-full pt-4 sm:pt-4 lg:pt-8">
        <QuizFlow
          topicIds={finalTopicIds}
          topicToClassSubjectMap={topicToClassSubjectMap}
          limit={questionCount}
          questionTypes={selectedQuestionTypes}
          studentId={studentId}
          timerMode={timerMode}
          timerValue={timerValue}
          onStatusChange={setQuizStatus}
          onQuit={() => {
            setShowQuiz(false);
            setSelectedBookIds([]);
            setSelectedChapterIds([]);
            setSelectedTopicIds([]);
            setQuestionCount(5);
            setTimerMode("none");
            setTimerValue(0);
          }}
          context="PRACTICE"
        />
      </div>
    );
  }

  // ─── Setup View ───────────────────────────────────────────────────────────
  // Avoid hydration mismatch by waiting for mount
  if (!mounted) {
    return (
      <PracticeSetupSkeleton />
    );
  }

  return (
    <div className="flex flex-col w-full pt-10">
      {/* Dynamic Header: Hidden in Quiz Mode */}
      <div className="mb-6 sm:mb-8 text-center sm:text-left">
        <h1 className="text-xl sm:text-2xl md:text-3xl font-black text-foreground tracking-tight">
          Practice Center
        </h1>
        <p className="text-muted-foreground mt-2 text-sm sm:text-base">
          Master your topics with personalized practice sessions.
        </p>
      </div>

      <Card className="w-full shadow-none rounded-3xl border-2 border-b-8 border-border overflow-hidden bg-muted/80">
        <CardHeader className="bg-muted/50 border-b border-border p-4 sm:p-6 space-y-4">
          {/* Mode Toggle */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSessionMode("PRACTICE")}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm transition-all border-2 ${sessionMode === "PRACTICE"
                ? "bg-primary border-primary text-primary-foreground shadow-md shadow-primary/20"
                : "bg-card border-border text-muted-foreground hover:border-primary/35"
                }`}
            >
              <GraduationCap size={16} /> Practice
            </button>
            <button
              onClick={() => setSessionMode("EXAM")}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm transition-all border-2 ${sessionMode === "EXAM"
                ? "bg-chart-4 border-chart-4 text-primary-foreground shadow-md shadow-chart-4/25"
                : "bg-card border-border text-muted-foreground hover:border-chart-4/50"
                }`}
            >
              <FlaskConical size={16} /> Exam
              <span className="text-[10px] font-black uppercase bg-muted text-muted-foreground px-1.5 py-0.5 rounded-full ml-1">
                Soon
              </span>
            </button>
          </div>
          <div>
            <CardTitle className="text-xl sm:text-2xl font-bold text-primary">
              {sessionMode === "PRACTICE" ? "Practice Session Setup" : "Exam Mode Setup"}
            </CardTitle>
            <p className="text-sm text-muted-foreground mt-1 font-medium">
              {sessionMode === "PRACTICE"
                ? "Pick the books, chapters, and topics you want to practise."
                : "Exam mode is coming soon — switch to Practice to continue."}
            </p>
          </div>
        </CardHeader>

        <CardContent className="space-y-8 p-6 sm:p-8 bg-card">

          {/* ── Step 1: Scope Selection ─────────────────────────────────────── */}
          <div className="space-y-2">
            <p className="text-xs font-black uppercase tracking-widest text-muted-foreground">Step 1 · Choose Scope</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <MultiSelect
                label="Books"
                icon={<BookOpen size={14} className="text-primary/60" />}
                options={bookOptions}
                selected={selectedBookIds}
                onChange={handleBookChange}
                placeholder="Select books..."
              />
              <MultiSelect
                label="Chapters"
                icon={<Layers size={14} className="text-primary/60" />}
                options={chapterOptions}
                selected={selectedChapterIds}
                onChange={handleChapterChange}
                placeholder="Select chapters..."
                disabled={selectedBookIds.length === 0}
                disabledReason="Select a book first"
              />
              <MultiSelect
                label="Topics"
                icon={<FileText size={14} className="text-primary/60" />}
                options={topicOptions}
                selected={selectedTopicIds}
                onChange={setSelectedTopicIds}
                placeholder="Select topics (optional)..."
                disabled={selectedBookIds.length === 0}
                disabledReason="Select a book first"
              />
            </div>

            {/* Summary pill */}
            {finalTopicIds.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-2 animate-in fade-in duration-300">
                <span className="text-xs text-muted-foreground font-bold uppercase tracking-wide">Selected:</span>
                <span className="inline-flex items-center gap-1.5 bg-sidebar-accent border border-primary/15 text-primary text-xs font-bold px-3 py-1 rounded-full">
                  {finalTopicIds.length} topic{finalTopicIds.length !== 1 ? "s" : ""}
                </span>
                <span className="inline-flex items-center gap-1.5 bg-muted border border-border text-muted-foreground text-xs font-bold px-3 py-1 rounded-full">
                  {maxQuestions} question{maxQuestions !== 1 ? "s" : ""} available
                </span>
                {(selectedBookIds.length > 0 || selectedTopicIds.length > 0) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedBookIds([]);
                      setSelectedChapterIds([]);
                      setSelectedTopicIds([]);
                    }}
                    className="text-xs text-muted-foreground hover:text-destructive font-bold flex items-center gap-1 transition-colors ml-1"
                  >
                    <X size={12} /> Clear all
                  </button>
                )}
              </div>
            )}
          </div>

          {/* ── Step 2: Session Settings (only when topics selected) ──────── */}
          {finalTopicIds.length > 0 && (
            <div className="border-t border-border pt-8 space-y-8 animate-in fade-in slide-in-from-top-2 duration-400">
              <p className="text-xs font-black uppercase tracking-widest text-muted-foreground">Step 2 · Configure Session</p>

              {/* Question Count Slider */}
              <div className="space-y-3">
                <div className="flex justify-between items-end">
                  <div>
                    <Label htmlFor="question-count" className="font-bold text-foreground block">
                      Question Limit
                    </Label>
                    <p className="text-xs text-muted-foreground font-medium mt-0.5">
                      How many questions in this session?
                    </p>
                  </div>
                  <span className="text-2xl font-black text-primary bg-sidebar-accent px-5 py-2 rounded-2xl border border-primary/15 leading-none">
                    {questionCount}
                    <span className="text-xs font-normal text-primary/60 ml-1">/ {maxQuestions}</span>
                  </span>
                </div>
                <input
                  id="question-count"
                  type="range"
                  min={minVal}
                  max={maxQuestions}
                  value={questionCount}
                  onChange={(e) => setQuestionCount(Number(e.target.value))}
                  disabled={maxQuestions === 0}
                  className="w-full h-2.5 rounded-full appearance-none cursor-pointer transition-all [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-6 [&::-webkit-slider-thumb]:h-6 [&::-webkit-slider-thumb]:bg-primary [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-4 [&::-webkit-slider-thumb]:border-background [&::-webkit-slider-thumb]:shadow-lg [&::-webkit-slider-thumb]:hover:scale-110 [&::-webkit-slider-thumb]:transition-transform"
                  style={{
                    background: `linear-gradient(to right, var(--primary) ${sliderProgress}%, var(--border) ${sliderProgress}%)`,
                  }}
                />
                {maxQuestions === 0 && (
                  <p className="text-sm text-destructive font-bold flex items-center gap-1">
                    ⚠️ No questions available for the selected topics.
                  </p>
                )}
              </div>

              {/* Question Formats */}
              <div className="space-y-4">
                <div>
                  <Label className="font-bold text-foreground block">Question Formats</Label>
                  <p className="text-xs text-muted-foreground font-medium mt-0.5">
                    Select the types of questions to include
                  </p>
                </div>
                <div className="flex flex-wrap gap-3">
                  {[
                    { id: "MCQ", label: "Multiple Choice", icon: <CheckCheck size={14} /> },
                    { id: "MSQ", label: "Multiple Select", icon: <Layers size={14} /> },
                    { id: "TRUE_FALSE", label: "True / False", icon: <FileText size={14} /> },
                  ].map((type) => {
                    const isSelected = selectedQuestionTypes.includes(type.id as QuestionType);
                    return (
                      <button
                        key={type.id}
                        type="button"
                        onClick={() => {
                          setSelectedQuestionTypes((prev) =>
                            isSelected
                              ? prev.length > 1
                                ? prev.filter((t) => t !== type.id as QuestionType)
                                : prev
                              : [...prev, type.id as QuestionType]
                          );
                        }}
                        className={`flex items-center gap-2 px-4 py-3 rounded-xl border-2 font-bold text-sm transition-all active:scale-95 ${isSelected
                          ? "border-primary bg-primary text-primary-foreground shadow-lg shadow-primary/20"
                          : "border-border bg-card hover:border-primary/35 text-muted-foreground hover:text-primary"
                          }`}
                      >
                        {type.icon}
                        {type.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Timer Mode */}
              <div className="space-y-4">
                <div>
                  <Label className="font-bold text-foreground block">Timer</Label>
                  <p className="text-xs text-muted-foreground font-medium mt-0.5">
                    Set a time limit per question or for the whole session
                  </p>
                </div>

                {/* Timer Type Toggle */}
                <div className="flex items-center gap-2 p-1 bg-muted rounded-xl w-fit">
                  {(["none", "per_question", "total_session"] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => {
                        setTimerMode(mode);
                        setTimerValue(0); // reset value on mode switch
                      }}
                      className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${timerMode === mode
                        ? "bg-card text-primary shadow-sm border border-border"
                        : "text-muted-foreground hover:text-foreground"
                        }`}
                    >
                      {mode === "none" ? "Off" : mode === "per_question" ? "⏱ Per Question" : "⏳ Total Session"}
                    </button>
                  ))}
                </div>

                {/* Per Question Options */}
                {timerMode === "per_question" && (
                  <div className="grid grid-cols-3 gap-3 animate-in fade-in duration-200">
                    {[30, 45, 60].map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setTimerValue(t)}
                        className={`px-4 py-4 rounded-2xl border-2 font-bold transition-all active:scale-95 ${timerValue === t
                          ? "border-primary bg-primary text-primary-foreground shadow-lg shadow-primary/20"
                          : "border-border bg-card hover:border-primary/35 text-muted-foreground hover:text-primary shadow-sm"
                          }`}
                      >
                        {t}s
                        <span className={`text-[10px] block font-bold uppercase tracking-wider mt-1 ${timerValue === t ? "text-primary-foreground/90" : "text-muted-foreground"}`}>
                          per question
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {/* Total Session Options */}
                {timerMode === "total_session" && (
                  <div className="space-y-4 animate-in fade-in duration-200">
                    <div className="grid grid-cols-4 gap-3">
                      {[5, 10, 15, 20].map((mins) => (
                        <button
                          key={mins}
                          type="button"
                          onClick={() => setTimerValue(mins * 60)}
                          className={`px-4 py-4 rounded-2xl border-2 font-bold transition-all active:scale-95 ${timerValue === mins * 60
                            ? "border-primary bg-primary text-primary-foreground shadow-lg shadow-primary/20"
                            : "border-border bg-card hover:border-primary/35 text-muted-foreground hover:text-primary shadow-sm"
                            }`}
                        >
                          {mins}m
                          <span className={`text-[10px] block font-bold uppercase tracking-wider mt-1 ${timerValue === mins * 60 ? "text-primary-foreground/90" : "text-muted-foreground"}`}>
                            total
                          </span>
                        </button>
                      ))}
                    </div>

                    {/* Custom Minute Input */}
                    <div className="flex items-center gap-3 bg-muted p-4 rounded-2xl border border-border">
                      <Label htmlFor="custom-minutes" className="text-sm font-bold text-muted-foreground shrink-0">
                        Custom Time:
                      </Label>
                      <div className="relative flex-1">
                        <input
                          id="custom-minutes"
                          type="number"
                          min="1"
                          max="180"
                          placeholder="Minutes"
                          value={timerValue > 0 && timerValue % 60 === 0 && ![300, 600, 900, 1200].includes(timerValue) ? timerValue / 60 : ""}
                          onChange={(e) => {
                            const val = parseInt(e.target.value);
                            if (!isNaN(val) && val > 0) setTimerValue(val * 60);
                            else if (e.target.value === "") setTimerValue(0);
                          }}
                          className="w-full bg-card border border-border rounded-xl px-4 py-2 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-ring pr-12"
                        />
                        <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-muted-foreground">
                          min
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Timer summary hint */}
                {timerMode !== "none" && timerValue === 0 && (
                  <p className="text-xs text-warning font-semibold">
                    👆 Pick a time value above to activate the timer.
                  </p>
                )}
                {timerMode === "per_question" && timerValue > 0 && (
                  <p className="text-xs text-muted-foreground font-medium">
                    Each question must be answered within <span className="font-bold text-foreground">{timerValue}s</span>. Unanswered questions count as wrong.
                  </p>
                )}
                {timerMode === "total_session" && timerValue > 0 && (
                  <p className="text-xs text-muted-foreground font-medium">
                    You have <span className="font-bold text-foreground">{timerValue / 60} minutes</span> to complete all {questionCount} questions.
                  </p>
                )}
              </div>
            </div>
          )}
        </CardContent>

        <CardFooter className="bg-muted/80 border-t border-border flex flex-col sm:flex-row sm:justify-between items-center gap-4">
          {sessionMode === "EXAM" && (
            <p className="text-sm text-chart-4 font-bold">
              🚧 Exam mode is coming soon. Switch to Practice to continue.
            </p>
          )}
          {sessionMode === "PRACTICE" && finalTopicIds.length > 1 && (
            <p className="text-xs text-muted-foreground font-medium">
              Note: Session will use questions from all {finalTopicIds.length} selected topics.
            </p>
          )}
          {sessionMode === "PRACTICE" && finalTopicIds.length === 0 && (
            <p className="text-xs text-muted-foreground font-medium">
              Select at least one book to begin.
            </p>
          )}
          <Button
            variant="default"
            onClick={handleStart}
            disabled={!canStart}
            className="px-10 py-7 rounded-2xl font-black text-xl shadow-xl shadow-primary/25 hover:translate-y-1 transition-all w-full sm:w-auto"
          >
            Start Session Now
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
