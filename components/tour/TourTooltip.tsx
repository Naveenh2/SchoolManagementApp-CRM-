"use client";

import { type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { useTour } from "./TourProvider";

type Placement = "right" | "bottom" | "left" | "top";

const TOOLTIP_Z = "z-100";
const TOOLTIP_W = "w-[min(18rem,calc(100vw-2rem))]";

function TooltipArrow({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "size-2.5 rotate-45 border border-border bg-card shadow-sm",
        className,
      )}
      aria-hidden
    />
  );
}

function MobileBottomTooltip({ children }: { children: ReactNode }) {
  return (
    <div className={`absolute left-1/2 top-full mt-3 -translate-x-1/2 ${TOOLTIP_Z} sm:hidden`}>
      <div className="absolute left-1/2 -top-[5px] -translate-x-1/2">
        <TooltipArrow className="border-b-0 border-r-0" />
      </div>
      <Card className={cn(TOOLTIP_W, "py-0 shadow-lg")}>
        <CardContent className="p-4">{children}</CardContent>
      </Card>
    </div>
  );
}

export function TourTooltip({ placement = "bottom" }: { placement?: Placement }) {
  const { currentStepDef, tourStep, totalSteps, goNext, skipTour } = useTour();
  if (!currentStepDef) return null;

  const isLast = tourStep === totalSteps - 1;
  const content = (
    <TooltipContent
      stepDef={currentStepDef}
      tourStep={tourStep}
      totalSteps={totalSteps}
      isLast={isLast}
      goNext={goNext}
      skipTour={skipTour}
    />
  );

  if (placement === "top") {
    return (
      <>
        <MobileBottomTooltip>{content}</MobileBottomTooltip>
        <div
          className={`hidden sm:flex flex-col items-center absolute left-1/2 bottom-full mb-3 -translate-x-1/2 ${TOOLTIP_Z}`}
        >
          <Card className={cn(TOOLTIP_W, "py-0 shadow-lg")}>
            <CardContent className="p-4">{content}</CardContent>
          </Card>
          <div className="-mt-[6px]">
            <TooltipArrow className="border-t-0 border-l-0" />
          </div>
        </div>
      </>
    );
  }

  if (placement === "bottom") {
    return (
      <div
        className={`absolute left-1/2 top-full mt-3 -translate-x-1/2 flex flex-col items-center ${TOOLTIP_Z}`}
      >
        <div className="absolute left-1/2 -top-[5px] -translate-x-1/2">
          <TooltipArrow className="border-b-0 border-r-0" />
        </div>
        <Card className={cn(TOOLTIP_W, "py-0 shadow-lg")}>
          <CardContent className="p-4">{content}</CardContent>
        </Card>
      </div>
    );
  }

  if (placement === "left") {
    return (
      <>
        <MobileBottomTooltip>{content}</MobileBottomTooltip>
        <div
          className={`hidden sm:flex items-center absolute right-full top-1/2 mr-3 -translate-y-1/2 ${TOOLTIP_Z}`}
        >
          <div className="absolute -right-[5px] top-1/2 -translate-y-1/2">
            <TooltipArrow className="border-b-0 border-l-0" />
          </div>
          <Card className={cn(TOOLTIP_W, "py-0 shadow-lg")}>
            <CardContent className="p-4">{content}</CardContent>
          </Card>
        </div>
      </>
    );
  }

  return (
    <>
      <MobileBottomTooltip>{content}</MobileBottomTooltip>
      <div
        className={`hidden sm:flex items-start absolute left-full top-0 ml-3 ${TOOLTIP_Z}`}
      >
        <Card className={cn(TOOLTIP_W, "py-0 shadow-lg")}>
          <CardContent className="p-4">{content}</CardContent>
        </Card>
        <div className="absolute -left-[5px] top-6 -translate-y-1/2">
          <TooltipArrow className="border-t-0 border-r-0" />
        </div>
      </div>
    </>
  );
}

function TooltipContent({
  stepDef,
  tourStep,
  totalSteps,
  isLast,
  goNext,
  skipTour,
}: {
  stepDef: { title: string; description: string };
  tourStep: number;
  totalSteps: number;
  isLast: boolean;
  goNext: () => void;
  skipTour: () => void;
}) {
  return (
    <>
      <p className="text-[10px] font-semibold text-muted-foreground tracking-widest uppercase mb-1">
        STEP {tourStep + 1} OF {totalSteps}
      </p>
      <p className="font-bold text-sm mb-1.5 text-card-foreground">{stepDef.title}</p>
      <p className="text-xs text-muted-foreground leading-relaxed mb-3">{stepDef.description}</p>
      <div className="flex items-center justify-center gap-1 flex-nowrap overflow-x-auto py-1 px-2 no-scrollbar">
        {Array.from({ length: totalSteps }).map((_, i) => (
          <span
            key={i}
            className={cn(
              "w-1.5 h-1.5 rounded-full shrink-0",
              i === tourStep ? "bg-primary" : "bg-muted-foreground/35",
            )}
          />
        ))}
      </div>
      <div className="w-full flex items-center justify-between mt-3 gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={skipTour} className="tour-tooltip-btn">
          Skip tour
        </Button>
        <Button type="button" size="sm" onClick={goNext} className="tour-tooltip-btn">
          {isLast ? "Finish" : "Next →"}
        </Button>
      </div>
    </>
  );
}
