"use client";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatDate, getRandomMessageIndex } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { useState, useMemo } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import type { RevisionTopic } from "@/features/student/actions/student.action";
import Link from "next/link";
import { TourStep } from "@/components/tour/TourStep";

interface TodayRevisionsProps {
  revisions: RevisionTopic[];
}

const appreciationMessages = [
  "🎉 Amazing! You've completed all today's revisions!",
  "✨ Fantastic work! No more revisions for today!",
  "🌟 Great job! You're all caught up!",
  "🚀 Awesome! You've conquered today's goals!",
  "💪 Excellent effort! Rest and recharge!",
];

export function TodayRevisions({ revisions }: TodayRevisionsProps) {
  const [currentIndex, setCurrentIndex] = useState(0);

  // Compute sorted revisions and appreciation index during render
  const { sortedRevisions, appreciationIndex } = useMemo(() => {
    // Only sort and select random message when array actually changes
    const sorted = [...(revisions || [])].sort((a, b) => a.revision_counter - b.revision_counter);
    const idx = getRandomMessageIndex(
      appreciationMessages.length,
      Array.isArray(revisions) ? revisions.length : 0,
    );
    return { sortedRevisions: sorted, appreciationIndex: idx };
  }, [revisions]);

  if (!Array.isArray(revisions) || sortedRevisions.length === 0) {
    return (
      <TourStep
        target="TodayRevisions"
        placement="top"
        className="relative flex h-full min-h-64 w-full items-center justify-center"
      >
        <Card className="relative z-10 flex h-full w-full flex-col justify-center rounded-2xl border-2 border-b-8 border-chart-4 bg-secondary/50 p-8 text-center shadow-sm sm:rounded-3xl">
          <p className="mb-2 text-2xl font-bold text-chart-4">
            {appreciationMessages[appreciationIndex]}
          </p>
          <p className="text-sm font-medium text-muted-foreground">
            Great job keeping up with your revision schedule!
          </p>
        </Card>
      </TourStep>
    );
  }

  return (
    <TourStep target="TodayRevisions" placement="top" className="relative w-full h-full flex flex-col justify-center">
      {/* Card Stack */}
      <div className="relative w-full z-10 flex-1">
        <AnimatePresence mode="popLayout" initial={false}>
          {sortedRevisions.map((rev, index) => {
            // How far is this card from the current one in the stack
            const diff = (index - currentIndex + sortedRevisions.length) % sortedRevisions.length;

            // Only render up to 3 cards for the stack effect
            if (diff > 2 && sortedRevisions.length > 3) return null;

            const isCurrent = diff === 0;

            return (
              <motion.div
                key={rev.id || index}
                initial={{ opacity: 0, y: -20, scale: 0.95 }}
                animate={{
                  opacity: 1 - diff * 0.15,
                  y: diff * 10,
                  scale: 1 - diff * 0.04,
                  zIndex: 10 - diff,
                  height: isCurrent ? "100%" : "auto"
                }}
                exit={{ opacity: 0, y: 20, scale: 0.95 }}
                transition={{ duration: 0.3 }}
                className={isCurrent ? "relative w-full h-full" : "absolute top-0 left-0 w-full h-full"}
                style={{
                  pointerEvents: isCurrent ? "auto" : "none",
                }}
              >
                <Card
                  className={`relative overflow-hidden p-4 sm:p-5 md:p-6 rounded-2xl sm:rounded-3xl border-2 border-b-8 shadow-lg flex flex-col h-full transition-all ${diff === 0 ? "bg-card border-primary" : diff === 1 ? "bg-muted border-border" : "bg-muted border-border"}`}
                >
                  {diff === 0 && <div className="absolute inset-0 bg-primary/10 pointer-events-none z-0" />}
                  <div className={`relative z-10 flex flex-col h-full transition-opacity duration-300 ${isCurrent ? 'opacity-100' : 'opacity-0'}`}>
                    <p className="text-xs sm:text-sm font-medium text-muted-foreground mb-2">Revise today</p>
                    <h3 className="text-lg sm:text-xl md:text-2xl font-bold text-foreground mb-3 sm:mb-4 line-clamp-2 h-14 sm:h-16">
                      {rev.topic?.title || "Topic"}
                    </h3>

                    <div className="flex flex-col gap-2 sm:gap-3 mb-3 sm:mb-4 flex-1">
                      <div className="flex justify-between text-xs sm:text-sm gap-2 flex-wrap">
                        <span className="text-muted-foreground font-semibold">
                          Number of Times Revised: {rev.revision_counter || 0}
                        </span>
                        <span className="text-muted-foreground font-semibold text-right">
                          Last Revised on: {formatDate(new Date(rev.next_revision_at))}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-center gap-2 mt-auto relative z-20 shrink-0">
                      {isCurrent && sortedRevisions.length > 1 && (
                        <Button
                          variant="outline"
                          className="border-2 border-primary/30 text-primary rounded-xl shrink-0 bg-card shadow-none hover:border-primary hover:bg-primary/10 hover:shadow-[0_0_15px_hsl(var(--primary)/0.25)] border-b-4 transition-all w-10 h-10 sm:w-12 sm:h-12 px-0 cursor-pointer"
                          onClick={(e) => {
                            e.preventDefault();
                            setCurrentIndex((prev) => (prev - 1 + sortedRevisions.length) % sortedRevisions.length);
                          }}
                        >
                          <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
                        </Button>
                      )}

                      <Link href={`/student/learn/learning/${rev.topic?.id}?revision=true`} className="flex-1 min-w-0">
                        <Button
                          variant="outline"
                          className="border-2 border-primary/60 text-primary rounded-xl sm:rounded-2xl font-bold px-3 sm:px-4 py-2 sm:py-6 text-xs sm:text-base bg-card shadow-none hover:border-primary hover:bg-primary/10 hover:shadow-[0_0_15px_hsl(var(--primary)/0.25)] border-b-4 flex-1 w-full transition-all cursor-pointer"
                          tabIndex={isCurrent ? 0 : -1}
                        >
                          Let&apos;s Revise
                        </Button>
                      </Link>

                      {isCurrent && sortedRevisions.length > 1 && (
                        <Button
                          variant="outline"
                          className="border-2 border-primary/30 text-primary rounded-xl shrink-0 bg-card shadow-none hover:border-primary hover:bg-primary/10 hover:shadow-[0_0_15px_hsl(var(--primary)/0.25)] border-b-4 transition-all w-10 h-10 sm:w-12 sm:h-12 px-0 cursor-pointer"
                          onClick={(e) => {
                            e.preventDefault();
                            setCurrentIndex((prev) => (prev + 1) % sortedRevisions.length);
                          }}
                        >
                          <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
                        </Button>
                      )}
                    </div>
                  </div>
                </Card>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </TourStep>
  );
}