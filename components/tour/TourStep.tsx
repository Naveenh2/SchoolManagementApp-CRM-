"use client";

import { type ReactNode, useRef, useEffect } from "react";
import { useTour } from "./TourProvider";
import { TourTooltip } from "./TourTooltip";
import { cn } from "@/lib/utils";

type Placement = "right" | "bottom" | "left" | "top";

type TourStepProps = {
  target: string;
  placement?: Placement;
  children: ReactNode;
  className?: string;
  rounded?: string;
};

/**
 * Wraps a UI region that can be highlighted during a tour; `target` must match
 * a step in the active `TourProvider` `steps` array.
 */
export function TourStep({
  target,
  placement = "bottom",
  children,
  className,
  rounded = "rounded-3xl",
}: TourStepProps) {
  const { currentTarget, showTour } = useTour();
  const isTourTarget = currentTarget === target;
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isTourTarget && showTour && containerRef.current) {
      containerRef.current.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  }, [isTourTarget, showTour]);

  return (
    <div
      ref={containerRef}
      className={cn("relative", isTourTarget && showTour && "z-50 tour-target-active", className)}
    >
      {children}
      {isTourTarget && showTour && (
        <div
          className={cn(
            "pointer-events-none absolute inset-0 z-40 ring-2 ring-primary ring-offset-2 ring-offset-background",
            rounded,
          )}
        />
      )}
      {isTourTarget && showTour && <TourTooltip placement={placement} />}
    </div>
  );
}
