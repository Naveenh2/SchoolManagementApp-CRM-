"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  type ReactNode,
} from "react";
import type { TourStepDef } from "@/types/tour.types";

type TourContextValue = {
  showTour: boolean;
  tourStep: number;
  totalSteps: number;
  currentTarget: string | null;
  currentStepDef: TourStepDef | null;
  goNext: () => void;
  skipTour: () => void;
};

const TourContext = createContext<TourContextValue | null>(null);

export type TourProviderProps = {
  children: ReactNode;
  /** Ordered steps; `target` must match `TourStep` wrappers in the tree. */
  steps: TourStepDef[];
  initialShowTour?: boolean;
  /** On viewports &lt; 768px, drop steps whose `target` is in this list (e.g. sidebar items). */
  mobileExcludedTargets?: readonly string[];
  /** Called when the user finishes or skips (e.g. clear a role-specific cookie). */
  onTourEnd?: () => void | Promise<void>;
};

export function TourProvider({
  children,
  steps,
  initialShowTour = false,
  mobileExcludedTargets = [],
  onTourEnd,
}: TourProviderProps) {
  const [isMobile, setIsMobile] = useState(false);
  const [tourStep, setTourStep] = useState(0);
  const [showTour, setShowTour] = useState(initialShowTour);

  const excluded = useMemo(
    () => new Set(mobileExcludedTargets),
    [mobileExcludedTargets],
  );

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  const filteredSteps = useMemo(() => {
    if (!isMobile) return steps;
    return steps.filter((step) => !excluded.has(step.target));
  }, [isMobile, steps, excluded]);

  useEffect(() => {
    if (showTour) {
      document.documentElement.classList.add("tour-active");
    } else {
      document.documentElement.classList.remove("tour-active");
    }
    return () => document.documentElement.classList.remove("tour-active");
  }, [showTour]);

  const endTour = async () => {
    setShowTour(false);
    if (onTourEnd) {
      await onTourEnd();
    }
  };

  const goNext = () => {
    if (tourStep >= filteredSteps.length - 1) {
      void endTour();
    } else {
      setTourStep((s) => s + 1);
    }
  };

  const skipTour = () => {
    void endTour();
  };

  const currentStepDef = showTour ? filteredSteps[tourStep] : null;

  return (
    <TourContext.Provider
      value={{
        showTour,
        tourStep,
        totalSteps: filteredSteps.length,
        currentTarget: currentStepDef?.target ?? null,
        currentStepDef,
        goNext,
        skipTour,
      }}
    >
      {showTour && (
        <div
          className="fixed inset-0 z-30 bg-background/80 backdrop-blur-sm transition-opacity"
          aria-hidden
        />
      )}
      {children}
    </TourContext.Provider>
  );
}

export function useTour() {
  const ctx = useContext(TourContext);
  if (!ctx) throw new Error("useTour must be used inside TourProvider");
  return ctx;
}
