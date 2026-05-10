import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBook,
  faCompass,
  faCrown,
  faGem,
  faGraduationCap,
  faLock,
  faMedal,
  faSeedling,
  faShieldHalved,
  faStar,
  faTrophy,
} from "@fortawesome/free-solid-svg-icons";

type BadgeShape = "circle" | "hexagon" | "polygon";

const BADGE_CONFIG: Record<number, { icon: IconDefinition; shape: BadgeShape }> = {
  1: { icon: faSeedling, shape: "circle" },
  2: { icon: faBook, shape: "circle" },
  3: { icon: faCompass, shape: "circle" },
  4: { icon: faGraduationCap, shape: "hexagon" },
  5: { icon: faMedal, shape: "hexagon" },
  6: { icon: faStar, shape: "hexagon" },
  7: { icon: faTrophy, shape: "polygon" },
  8: { icon: faShieldHalved, shape: "polygon" },
  9: { icon: faGem, shape: "polygon" },
  10: { icon: faCrown, shape: "polygon" },
};

const SHAPE_CLASS: Record<BadgeShape, string> = {
  circle: "trophy-badge--circle",
  hexagon: "trophy-badge--hexagon",
  polygon: "trophy-badge--polygon",
};

function LevelBadge({
  level,
  state,
}: {
  level: number;
  state: "locked" | "current" | "completed";
}) {
  const config = BADGE_CONFIG[level] ?? BADGE_CONFIG[1];
  const Icon = config.icon;

  return (
    <div
      className={cn("trophy-badge", SHAPE_CLASS[config.shape])}
      data-tier={Math.min(10, Math.max(1, level))}
      data-state={state}
    >
      <FontAwesomeIcon
        icon={Icon}
        className={level >= 7 ? "size-5" : "size-4"}
      />
      {state === "locked" && (
        <div className="absolute -bottom-1 -right-1 rounded-full bg-card p-0.5 shadow-sm">
          <FontAwesomeIcon
            icon={faLock}
            className="size-2.5 text-muted-foreground"
          />
        </div>
      )}
    </div>
  );
}

interface TrophiesPanelProps {
  totalXp: number;
}

const TROPHY_LEVELS = [
  { level: 1, title: "Beginner Explorer", requiredXp: 0 },
  { level: 2, title: "Knowledge Seeker", requiredXp: 200 },
  { level: 3, title: "Smart Learner", requiredXp: 500 },
  { level: 4, title: "Rising Scholar", requiredXp: 1000 },
  { level: 5, title: "Concept Master", requiredXp: 2000 },
  { level: 6, title: "Academic Warrior", requiredXp: 3500 },
  { level: 7, title: "School Topper", requiredXp: 5000 },
  { level: 8, title: "Elite Performer", requiredXp: 8000 },
  { level: 9, title: "Future Achiever", requiredXp: 12000 },
  { level: 10, title: "Legend Scholar", requiredXp: 20000 },
];

export function TrophiesPanel({ totalXp }: TrophiesPanelProps) {
  const getCurrentLevel = (xp: number) => {
    let currentLevel = TROPHY_LEVELS[0];
    let nextLevel = TROPHY_LEVELS[1];

    for (let i = 0; i < TROPHY_LEVELS.length; i++) {
      if (xp >= TROPHY_LEVELS[i].requiredXp) {
        currentLevel = TROPHY_LEVELS[i];
        nextLevel = TROPHY_LEVELS[i + 1] ?? TROPHY_LEVELS[i];
      }
    }

    return {
      currentLevel,
      nextLevel,
      xpNeededForNext: Math.max(0, nextLevel.requiredXp - xp),
      isMaxLevel: currentLevel.level === TROPHY_LEVELS.length,
    };
  };

  const { currentLevel, nextLevel, xpNeededForNext, isMaxLevel } =
    getCurrentLevel(totalXp);

  return (
    <Card className="flex h-full min-w-0 w-full flex-col justify-center gap-2 rounded-2xl border-2 border-border border-b-8 p-4 shadow-sm sm:rounded-3xl sm:p-5 md:p-6">
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex shrink-0">
          <LevelBadge level={currentLevel.level} state="current" />
        </div>

        <div className="flex min-w-0 flex-col">
          <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Level {currentLevel.level}
          </span>
          <h3 className="truncate text-sm font-bold leading-tight text-foreground sm:text-base">
            {currentLevel.title}
          </h3>
        </div>
      </div>

      {isMaxLevel && (
        <div className="trophy-max-chip inline-flex items-center gap-1 self-start rounded px-2 py-0.5">
          <p className="text-xs font-semibold">🏆 Max Level!</p>
        </div>
      )}

      {!isMaxLevel && (
        <div className="flex items-center justify-between gap-2 rounded">
          <div className="flex flex-col gap-1">
            <p className="text-xs text-muted-foreground">
              <span className="font-bold text-foreground">Next :</span>{" "}
              {nextLevel.title}
            </p>
            <p className="shrink-0 text-xs font-semibold text-error">
              <span className="font-bold text-foreground">Required :</span>{" "}
              {xpNeededForNext} XP
            </p>
          </div>
        </div>
      )}
    </Card>
  );
}
