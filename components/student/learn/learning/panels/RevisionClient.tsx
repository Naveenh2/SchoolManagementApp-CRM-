"use client";

import { useState, useTransition, useMemo } from "react";
import { Button } from "@/components/ui/core-button";
import { Input } from "@/components/ui/core-input";
import { Badge } from "@/components/ui/core-badge";
import { Calendar, AlertCircle, CheckCircle2, Info, ShieldAlert } from "lucide-react";
import { scheduleRevisionAction } from "@/features/learning/actions/scheduleRevision.action";
import { showXpEarnedToast } from "@/components/gamification/showXpEarnedToast";
import {
  addGamificationCalendarDays,
  gamificationCalendarDayUtc,
} from "@/lib/gamification/gamification-calendar";
import { toast } from "sonner";

// ── Types ──────────────────────────────────────────────────────────────────
type Props = {
  topicId: number;
  initialInterval?: number;
  initialNextRevisionAt?: Date | string | null;
  initialPostponedCounter?: number;
  /** From server: revision work or quiz activity logged today for this topic. */
  initialWorkEvidenceToday?: boolean;
};

// ── Constants ──────────────────────────────────────────────────────────────
const presets = [
  { days: 1, bgColor: "bg-red-600" },
  { days: 3, bgColor: "bg-orange-400" },
  { days: 7, bgColor: "bg-yellow-500" },
  { days: 14, bgColor: "bg-lime-400" },
  { days: 30, bgColor: "bg-emerald-400" },
  { days: 60, bgColor: "bg-emerald-500" },
  { days: 90, bgColor: "bg-emerald-700" },
];

// ── Helpers ────────────────────────────────────────────────────────────────
function formatDate(date: Date): string {
  const dd = String(date.getDate()).padStart(2, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const yyyy = date.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

// ── DayButton ──────────────────────────────────────────────────────────────
function DayButton({
  days,
  bgColor,
  selected,
  loading,
  disabled,
  onClick,
  isBlocked,
}: {
  days: number | string;
  bgColor?: string;
  selected?: boolean;
  loading?: boolean;
  disabled?: boolean;
  onClick: () => void;
  isBlocked?: boolean;
}) {
  const isCustom = days === "+";

  return (
    <button
      onClick={onClick}
      disabled={loading || disabled || isBlocked}
      className={`flex flex-col items-stretch w-15.5 rounded-lg overflow-hidden shadow-md transition-all duration-150 ${
        loading || disabled || isBlocked
          ? "opacity-30 cursor-not-allowed grayscale" 
          : "hover:scale-105 active:scale-95"
      } ${selected ? 'ring-2 ring-offset-2 ring-purple-600' : ''}`}
    >
      <div
        className={`flex items-center justify-center h-13 ${isCustom ? "bg-gray-100" : bgColor
          } ${selected && !isCustom ? "brightness-110" : ""}`}
      >
        <span
          className={`text-xl font-bold leading-none select-none font-[Nunito] ${isCustom ? "text-gray-400" : "text-white"
            }`}
        >
          {days}
        </span>
      </div>

      <div className={`flex items-center justify-center h-6 border-t border-black/5 ${selected ? 'bg-purple-50' : 'bg-white'}`}>
        <span className={`text-xs font-semibold ${selected ? 'text-purple-700' : 'text-gray-600'}`}>Days</span>
      </div>
    </button>
  );
}

// ── Main Client Component ──────────────────────────────────────────────────
export default function RevisionClient({ 
  topicId, 
  initialInterval, 
  initialNextRevisionAt,
  initialPostponedCounter = 0,
  initialWorkEvidenceToday = false,
}: Props) {
  const [isPendingAction, startTransition] = useTransition();
  
  // Component State
  const [selected, setSelected] = useState<number | null>(initialInterval || null);
  const [activeDate, setActiveDate] = useState<Date | null>(initialNextRevisionAt ? new Date(initialNextRevisionAt) : null);
  const [postponedCounter, setPostponedCounter] = useState(initialPostponedCounter);
  const hasWorkEvidenceToday = initialWorkEvidenceToday;
  const [saveError, setSaveError] = useState<string | null>(null);
  const [customValue, setCustomValue] = useState("");
  const [showCustomInput, setShowCustomInput] = useState(false);

  /** Postpone rules (30/7-day UI) use this; DB counter is unchanged until schedule succeeds. */
  const rulesCounter = hasWorkEvidenceToday ? 0 : postponedCounter;
  const tokensUsed = rulesCounter;
  const isLimitReached = postponedCounter >= 3 && !hasWorkEvidenceToday;

  // Derived Values
  const { scheduledDate, overdueAt } = useMemo(() => {
    if (!activeDate) return { scheduledDate: null, overdueAt: null };

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const formatted = formatDate(activeDate);

    if (activeDate < today) {
      return { scheduledDate: null, overdueAt: formatted };
    } else {
      return { scheduledDate: formatted, overdueAt: null };
    }
  }, [activeDate]);

  // Real-time constraints (driven by effective postpone tier, not raw DB counter when work logged today)
  const constraints = useMemo(() => {
    if (!activeDate || isLimitReached) return null;

    if (rulesCounter === 1) {
      const deadline = new Date(activeDate.getTime() + 30 * 24 * 60 * 60 * 1000);
      return { windowDays: 30, deadline, label: "30-Day Window" };
    }
    if (rulesCounter === 2) {
      const deadline = new Date(activeDate.getTime() + 7 * 24 * 60 * 60 * 1000);
      return { windowDays: 7, deadline, label: "7-Day Window" };
    }
    return null;
  }, [activeDate, rulesCounter, isLimitReached]);

  /**
   * Block presets when they would violate postpone rules (same basis as scheduleRevisionAction).
   * Uses gamification calendar days for the new date so it matches the server.
   * When counter is 1 or 2, also cap interval length (30 / 7 days) for any postpone — not only
   * the absolute deadline, so e.g. "60 Days" cannot be chosen during a 30-day-window attempt.
   */
  const isPresetBlocked = (days: number) => {
    if (!activeDate || isLimitReached) return false;

    const todayGam = gamificationCalendarDayUtc(new Date());
    const targetNext = addGamificationCalendarDays(todayGam, days);
    const scheduledStr = activeDate.toISOString().split("T")[0];
    const targetStr = targetNext.toISOString().split("T")[0];
    const isPostpone = targetStr > scheduledStr;

    if (!isPostpone) return false;

    if (rulesCounter === 1 && days > 30) return true;
    if (rulesCounter === 2 && days > 7) return true;

    if (!constraints) return false;
    return targetNext.getTime() > constraints.deadline.getTime();
  };

  // ── Actions ─────────────────────────────────────────────────────────────
  const handleClick = (days: number) => {
    if (isLimitReached) {
      toast.error("Maximum 3 reschedules reached.");
      return;
    }

    if (isPresetBlocked(days)) {
      toast.error(
        constraints
          ? `Date exceeds the ${constraints.windowDays}-day limit for this attempt.`
          : "This interval is not allowed for your current reschedule attempt.",
      );
      return;
    }

    setSelected(days);
    setCustomValue("");
    setSaveError(null);

    const nextDate = new Date();
    nextDate.setHours(0, 0, 0, 0);
    nextDate.setDate(nextDate.getDate() + days);

    startTransition(async () => {
      const result = await scheduleRevisionAction(topicId, days);
      if (result.success) {
        setActiveDate(nextDate);
        setPostponedCounter(result.postponedCounter);
        if (result.xpAwarded > 0) {
          showXpEarnedToast(result.xpAwarded, "Revision completed");
        }
      } else {
        setSaveError(result.error ?? "Failed to schedule revision.");
        setSelected(initialInterval || null);
        setActiveDate(initialNextRevisionAt ? new Date(initialNextRevisionAt) : null);
      }
    });
  };

  const handleCustomSave = () => {
    const parsed = parseInt(customValue);
    if (isNaN(parsed) || parsed <= 0) return;
    handleClick(parsed);
    setShowCustomInput(false);
  };

  const isCustomSelected = selected !== null && !presets.some(p => p.days === selected);

  // ── Render ───────────────────────────────────────────────────────────────
  return (
    <div className="mt-10 mb-10">
      <div className="max-w-2xl mx-auto py-8 px-4 flex flex-col gap-6 bg-white rounded-2xl shadow-sm border border-slate-100">

        {/* ── Revision Scheduler ── */}
        <div className="flex flex-col items-center gap-5 font-[Nunito] tracking-wide">
          <div className="text-center">
            <h2 className="text-xl font-extrabold text-slate-900 tracking-tight m-0">
              Schedule Next Revision
            </h2>
            <p className="text-sm text-slate-400 mt-1">Consistency is the key to mastery</p>
          </div>

          {/* Reschedule Info */}
          <div className="flex flex-col items-center gap-2 w-full max-w-sm">
             <div className="flex items-center justify-between w-full px-5 py-2 bg-slate-50 rounded-full border border-slate-100 shadow-xs">
               <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                 Reschedule tokens
               </span>
               <div className="flex gap-1">
                 {[1, 2, 3].map((i) => (
                   <span
                     key={i}
                     className={`w-2 h-2 rounded-full ${
                       i <= tokensUsed ? "bg-red-400 ring-2 ring-red-100" : "bg-purple-200"
                     }`}
                   />
                 ))}
               </div>
             </div>

             {hasWorkEvidenceToday && postponedCounter > 0 && !isLimitReached && (
               <div className="flex items-start gap-3 p-4 rounded-xl border-2 border-emerald-200 bg-emerald-50 text-emerald-950 w-full shadow-sm animate-in fade-in slide-in-from-top-2 duration-300">
                 <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-emerald-600" />
                 <div className="text-xs leading-normal font-semibold">
                   <p className="font-black uppercase tracking-tighter text-[11px] mb-1 text-emerald-800">
                     Work logged today
                   </p>
                   <p className="opacity-90">
                     Your next schedule will reset tokens and lift interval limits, matching server rules.
                   </p>
                 </div>
               </div>
             )}

             {constraints && !isLimitReached && (
                <div className={`flex items-start gap-3 p-4 rounded-xl border-2 w-full shadow-sm animate-in fade-in slide-in-from-top-2 duration-300 ${
                  rulesCounter === 1 ? "bg-blue-50 border-blue-100 text-blue-900" : "bg-amber-50 border-amber-100 text-amber-900"
                }`}>
                  <ShieldAlert className={`w-5 h-5 shrink-0 mt-0.5 ${rulesCounter === 1 ? "text-blue-500" : "text-amber-500"}`} />
                  <div className="text-xs leading-normal">
                    <p className="font-black uppercase tracking-tighter text-[11px] mb-1">{constraints.label}</p>
                    <p className="font-semibold opacity-80">Your revision must be scheduled before <span className="underline">{constraints.deadline.toLocaleDateString()}</span>.</p>
                  </div>
                </div>
             )}

             {isLimitReached && (
               <div className="flex items-start gap-3 p-4 bg-red-50 border-2 border-red-100 rounded-xl w-full shadow-sm animate-in shake duration-500">
                 <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                 <p className="text-xs text-red-900 leading-normal font-bold">
                   Reschedule limit reached. You must complete this session to reset your tokens.
                 </p>
               </div>
             )}
          </div>

          {/* Day Buttons Row */}
          <div className="flex items-center gap-3 flex-wrap justify-center w-full">
            {presets.map(({ days, bgColor }) => {
              const blocked = isPresetBlocked(days);
              return (
                  <DayButton
                    key={days}
                    days={days}
                    bgColor={bgColor}
                    selected={selected === days}
                    loading={isPendingAction}
                    disabled={isLimitReached}
                    isBlocked={blocked}
                    onClick={() => handleClick(days)}
                  />
              )
            })}

            {(!showCustomInput && !isCustomSelected) ? (
              <DayButton
                days="+"
                selected={false}
                loading={isPendingAction}
                disabled={isLimitReached}
                onClick={() => setShowCustomInput(true)}
              />
            ) : isCustomSelected && !showCustomInput ? (
                <DayButton
                  days={selected!}
                  bgColor="bg-purple-600"
                  selected={true}
                  loading={isPendingAction}
                  disabled={isLimitReached}
                  onClick={() => setShowCustomInput(true)}
                />
            ) : (
              <div className="flex flex-col items-center gap-1">
                <Input
                  type="number"
                  placeholder="?"
                  value={customValue}
                  autoFocus
                  disabled={isLimitReached}
                  onChange={(e) => setCustomValue(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleCustomSave()}
                  className="w-16 h-10 text-center text-sm font-bold rounded-lg border-purple-300 focus-visible:ring-purple-400"
                />
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={handleCustomSave}
                  disabled={isPendingAction || !customValue || isLimitReached}
                  className="h-6 text-[10px] px-2 text-purple-600 font-bold hover:bg-purple-50"
                >
                  Apply
                </Button>
              </div>
            )}
          </div>

          {/* Status Badges & Actions */}
          <div className="flex flex-col items-center gap-4 mt-2">
              {scheduledDate && (
                <Badge className="flex items-center gap-2 px-6 py-3 rounded-full bg-linear-to-r from-emerald-500 to-emerald-700 text-white text-sm font-bold border-0 shadow-lg shadow-emerald-100">
                  <Calendar className="w-4 h-4 shrink-0" />
                  Scheduled: {scheduledDate}
                </Badge>
              )}

              {overdueAt && (
                <div className="flex flex-col items-center gap-3">
                    <Badge className="flex items-center gap-2 px-6 py-3 rounded-full bg-linear-to-r from-amber-500 to-orange-600 text-white text-sm font-bold border-0 shadow-lg shadow-orange-100">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      Overdue: {overdueAt}
                    </Badge>
                    {!isLimitReached && (
                      <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">Update interval to clear</p>
                    )}
                </div>
              )}

              {!selected && !overdueAt && (
                  <Badge variant="outline" className="text-slate-400 border-slate-200 px-6 py-2 rounded-full font-bold uppercase text-[10px]">
                      Ready for next session
                  </Badge>
              )}
          </div>

          {/* Error message */}
          {saveError && (
            <div className="bg-red-50 text-red-600 text-[11px] px-4 py-2 rounded-xl border border-red-200 font-bold flex items-center gap-2 animate-in slide-in-from-bottom-2">
              <Info className="w-3.5 h-3.5" />
              {saveError}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
