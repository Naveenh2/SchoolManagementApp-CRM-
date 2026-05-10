import React, { useRef, useEffect } from "react";
import {
  View,
  StyleSheet,
  ScrollView,
  Dimensions,
  Text,
  TouchableOpacity,
  Animated,
  type ViewStyle,
} from "react-native";
import { useThemeColors } from "@core/hooks/useThemeColors";
import { fontFamily } from "@core/theme/fonts";

// ─── Types (copied from @/types/tour.types for mobile compatibility) ─────────
export type TourStepDef = {
  target: string;
  title: string;
  description: string;
};

// ─── Types ────────────────────────────────────────────────────────────────────
type Placement = "right" | "bottom" | "left" | "top";

type DashboardTourStepProps = {
  target: string;
  placement?: Placement;
  children: React.ReactNode;
  style?: object;
  rounded?: number;
};

// ─── Tour Provider Wrapper for Mobile ─────────────────────────────────────────
// Mobile adaptation of useTour hook that handles context properly
type TourContextValue = {
  showTour: boolean;
  currentTarget: string | null;
  currentStepDef: TourStepDef | null;
  goNext: () => void;
  skipTour: () => void;
  tourStep: number;
  totalSteps: number;
  registerScrollCallback: (cb: (y: number) => void) => () => void;
  scrollToTarget: (y: number) => void;
};

const TourContext = React.createContext<TourContextValue | null>(null);

// Scroll callback registry for tour steps to request scrolling
let scrollCallback: ((y: number) => void) | null = null;

export function MobileTourProvider({
  children,
  steps,
  initialShowTour = false,
  onTourEnd,
}: {
  children: React.ReactNode;
  steps: TourStepDef[];
  initialShowTour?: boolean;
  onTourEnd?: () => void | Promise<void>;
}) {
  const [tourStep, setTourStep] = React.useState(0);
  const [showTour, setShowTour] = React.useState(initialShowTour);

  // Respond to external showTour changes
  const showTourRef = React.useRef(showTour);
  React.useEffect(() => {
    showTourRef.current = showTour;
  }, [showTour]);

  React.useEffect(() => {
    if (initialShowTour && !showTourRef.current) {
      setShowTour(true);
      setTourStep(0);
    }
  }, [initialShowTour, showTourRef]);

  // Register scroll callback from parent ScrollView
  const registerScrollCallback = React.useCallback((cb: (y: number) => void) => {
    scrollCallback = cb;
    return () => {
      scrollCallback = null;
    };
  }, []);

  const scrollToTarget = React.useCallback((y: number) => {
    if (scrollCallback) {
      scrollCallback(y);
    }
  }, []);

  const endTour = async () => {
    setShowTour(false);
    setTourStep(0);
    if (onTourEnd) {
      await onTourEnd();
    }
  };

  const goNext = () => {
    if (tourStep >= steps.length - 1) {
      void endTour();
    } else {
      setTourStep((s) => s + 1);
    }
  };

  const skipTour = () => {
    void endTour();
  };

  const currentStepDef = showTour ? steps[tourStep] : null;

  return (
    <TourContext.Provider
      value={{
        showTour,
        currentTarget: currentStepDef?.target ?? null,
        currentStepDef,
        goNext,
        skipTour,
        tourStep,
        totalSteps: steps.length,
        registerScrollCallback,
        scrollToTarget,
      }}
    >
      {children}
    </TourContext.Provider>
  );
}

function useMobileTour() {
  const ctx = React.useContext(TourContext);
  if (!ctx) {
    // Return default values if not in provider
    return {
      showTour: false,
      currentTarget: null,
      currentStepDef: null,
      goNext: () => {},
      skipTour: () => {},
      tourStep: 0,
      totalSteps: 0,
      registerScrollCallback: () => () => {},
      scrollToTarget: () => {},
    };
  }
  return ctx;
}

// Export hook for consumers
export const useDashboardTour = useMobileTour;

// ─── Tour Tooltip for Mobile ──────────────────────────────────────────────────
function TourTooltip({
  placement,
  onNext,
  onSkip,
  stepDef,
  currentStep,
  totalSteps,
  parentPageX,
}: {
  placement: Placement;
  onNext: () => void;
  onSkip: () => void;
  stepDef: TourStepDef | null;
  currentStep: number;
  totalSteps: number;
  parentPageX: number;
}) {
  const theme = useThemeColors();
  const [fadeAnim] = React.useState(() => new Animated.Value(0));

  React.useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 200,
      useNativeDriver: true,
    }).start();
  }, [fadeAnim]);

  const isLast = currentStep === totalSteps - 1;

  // Get screen width for centering calculation
  const screenWidth = Dimensions.get("window").width;
  const tooltipWidth = 288;
  // Center tooltip horizontally on screen: (screenWidth - tooltipWidth) / 2
  const screenCenterLeft = (screenWidth - tooltipWidth) / 2;
  // Calculate offset relative to parent: targetScreenPos - parentScreenPos
  const leftOffset = screenCenterLeft - parentPageX;

  // Last step: tooltip on top to avoid going off-screen
  // Other steps: tooltip on bottom
  const tooltipPositionStyle: ViewStyle = isLast
    ? {
        bottom: "100%" as const,
        marginBottom: 12,
        left: leftOffset,
      }
    : {
        top: "100%" as const,
        marginTop: 12,
        left: leftOffset,
      };

  // Arrow points down for last step (tooltip above), up for others (tooltip below)
  const arrowPositionStyle: ViewStyle = isLast
    ? {
        position: "absolute",
        bottom: -6,
        left: tooltipWidth / 2 - 6,
        width: 12,
        height: 12,
        backgroundColor: theme.card,
        borderWidth: 2,
        borderColor: theme.primary,
        borderTopWidth: 0,
        borderLeftWidth: 0,
        transform: [{ rotate: "45deg" }],
      }
    : {
        position: "absolute",
        top: -6,
        left: tooltipWidth / 2 - 6,
        width: 12,
        height: 12,
        backgroundColor: theme.card,
        borderWidth: 2,
        borderColor: theme.primary,
        borderBottomWidth: 0,
        borderRightWidth: 0,
        transform: [{ rotate: "45deg" }],
      };

  return (
    <Animated.View
      style={[
        styles.tooltip,
        tooltipPositionStyle,
        {
          opacity: fadeAnim,
          backgroundColor: theme.card,
          borderColor: theme.primary,
        },
      ]}
    >
      {/* Arrow indicator */}
      <View style={arrowPositionStyle} />

      {/* Step indicator */}
      <Text style={[styles.stepIndicator, { color: theme.textMuted }]}>
        STEP {currentStep + 1} OF {totalSteps}
      </Text>

      {/* Title */}
      <Text style={[styles.tooltipTitle, { color: theme.text }]}>
        {stepDef?.title}
      </Text>

      {/* Description */}
      <Text style={[styles.tooltipDesc, { color: theme.textMuted }]}>
        {stepDef?.description}
      </Text>

      {/* Dots progress indicator */}
      <View style={styles.dotsContainer}>
        {Array.from({ length: totalSteps }).map((_, i) => (
          <View
            key={i}
            style={[
              styles.dot,
              {
                backgroundColor:
                  i === currentStep ? theme.primary : theme.textMuted + "59",
              },
            ]}
          />
        ))}
      </View>

      {/* Footer buttons */}
      <View style={styles.tooltipFooter}>
        <TouchableOpacity onPress={onSkip}>
          <Text style={[styles.skipText, { color: theme.text }]}>
            Skip tour
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={onNext}
          style={[styles.nextButton, { backgroundColor: theme.primary }]}
        >
          <Text style={styles.nextText}>
            {isLast ? "Finish" : "Next →"}
          </Text>
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export function DashboardTourStep({
  target,
  placement = "bottom",
  children,
  style,
  rounded = 12,
}: DashboardTourStepProps) {
  const { showTour, currentTarget, currentStepDef, goNext, skipTour, tourStep, totalSteps, scrollToTarget } =
    useMobileTour();
  const isTourTarget = currentTarget === target;
  const containerRef = useRef<View>(null);
  const theme = useThemeColors();
  const [parentPageX, setParentPageX] = React.useState(0);

  useEffect(() => {
    if (isTourTarget && showTour && containerRef.current) {
      // Scroll into view after a short delay to ensure layout is complete
      setTimeout(() => {
        containerRef.current?.measure((x, y, width, height, pageX, pageY) => {
          // Scroll to element with some padding above
          // Use 'y' (position within parent/ScrollView) not 'pageY' (position on screen)
          const scrollY = Math.max(0, y - 100);
          scrollToTarget(scrollY);
          // Store parent's screen X position for tooltip centering
          setParentPageX(pageX);
        });
      }, 100);
    }
  }, [isTourTarget, showTour, scrollToTarget]);

  return (
    <View
      ref={containerRef}
      style={[
        style,
        { position: "relative" },
        isTourTarget && showTour && {
          zIndex: 50,
        },
      ]}
    >
      {children}
      {isTourTarget && showTour && (
        <>
          {/* Full screen dim overlay - dashboard tour only */}
          <View
            style={{
              position: "absolute",
              top: -500,
              left: -500,
              width: Dimensions.get("window").width + 1000,
              height: Dimensions.get("window").height + 1000,
              backgroundColor: "rgba(0, 0, 0, 0.6)",
              zIndex: -1,
            }}
            pointerEvents="none"
          />
          {/* Highlight overlay - single border only */}
          <View
            style={[
              StyleSheet.absoluteFill,
              {
                borderRadius: rounded,
                borderWidth: 2,
                borderColor: theme.primary,
                zIndex: 1,
              },
            ]}
            pointerEvents="none"
          />
          {/* Tooltip */}
          <TourTooltip
            placement={placement}
            onNext={goNext}
            onSkip={skipTour}
            stepDef={currentStepDef}
            currentStep={tourStep}
            totalSteps={totalSteps}
            parentPageX={parentPageX}
          />
        </>
      )}
    </View>
  );
}

// ─── Dashboard Tour Provider Export ─────────────────────────────────────────
export { MobileTourProvider as DashboardTourProvider };

// ─── Predefined Dashboard Tour Steps ──────────────────────────────────────────
// Replicated from constants/student-tour.constants.ts for mobile dashboard
export const dashboardTourSteps: TourStepDef[] = [
  {
    target: "Streak",
    title: "Streak panel",
    description: "Track your daily consistency and keep the streak going.",
  },
  {
    target: "Freezes",
    title: "Streak Freeze",
    description: "Use streak freezes to protect your streak when you miss a day.",
  },
  {
    target: "Trophies",
    title: "Trophy level",
    description: "Your current level and how much XP you need to reach the next one.",
  },
  {
    target: "DailyActivity",
    title: "Daily Activity",
    description: "See your learning activity over the last 14 days.",
  },
  {
    target: "SubjectFocus",
    title: "Subject Focus",
    description: "Track which subjects you've studied most.",
  },
  {
    target: "Statistics",
    title: "Statistics",
    description: "See overall progress, accuracy and total XP at a glance.",
  },
  {
    target: "TodayRevisions",
    title: "Today's revisions",
    description: "Revisit topics scheduled for today to keep memory fresh.",
  },
  {
    target: "Backlogs",
    title: "Backlogs",
    description: "Clear overdue revisions so you don't fall behind.",
  },
  {
    target: "WeakTopics",
    title: "Weak topics",
    description: "Focus on topics where your accuracy is low to improve faster.",
  },
  {
    target: "SubjectPerformance",
    title: "Subject-wise performance",
    description: "Compare accuracy and progress across subjects.",
  },
];

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  tooltip: {
    position: "absolute",
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    width: 288, // min(18rem, calc(100vw - 2rem)) ~ 288px
    maxWidth: Dimensions.get("window").width - 32,
    zIndex: 100,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 10,
  },
  stepIndicator: {
    fontFamily: fontFamily.nunitoSemiBold,
    fontSize: 10,
    letterSpacing: 1,
    textTransform: "uppercase",
    marginBottom: 4,
  },
  tooltipTitle: {
    fontFamily: fontFamily.nunitoBold,
    fontSize: 14,
    marginBottom: 4,
  },
  tooltipDesc: {
    fontFamily: fontFamily.nunitoRegular,
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 12,
  },
  dotsContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
    marginBottom: 12,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  tooltipFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 4,
  },
  skipText: {
    fontFamily: fontFamily.nunitoSemiBold,
    fontSize: 13,
  },
  nextButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
  },
  nextText: {
    fontFamily: fontFamily.nunitoBold,
    fontSize: 13,
    color: "#FFFFFF",
  },
});
