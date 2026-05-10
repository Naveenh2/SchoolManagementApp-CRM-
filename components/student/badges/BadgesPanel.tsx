import React, { useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { Card } from '@/components/ui/card';
import BadgeHexagon, { BadgeTier, BadgeCategory } from './BadgeHexagon';
import BadgeModal from './BadgeModal';

interface EarnedBadge {
  badgeId: number;
  name: string;
  category: BadgeCategory;
  tier: BadgeTier;
  earnedAt: string;
  description?: string;
  xpReward?: number;
  isEarned?: boolean;
  requirement?: string;
}

interface AllBadgeDef {
  id: number;
  name: string;
  category: BadgeCategory;
  tier: BadgeTier;
  description: string;
  xp_reward: number;
}

interface StudentProgress {
  topicsCompleted: number;
  avgScore: number;
  streakDays: number;
  consecutiveFullScores: number;
  revisionSum?: number;
}

interface BadgesPanelProps {
  allBadges: AllBadgeDef[];
  earnedBadges: EarnedBadge[];
  progress: StudentProgress | undefined;
}

const TIER_ORDER: Record<BadgeTier, number> = { BRONZE: 1, SILVER: 2, GOLD: 3, DIAMOND: 4 };

/** Unearned tier progress bar fill — maps to design tokens in globals.css */
const TIER_PROGRESS_BAR_CLASS: Record<BadgeTier, string> = {
  BRONZE: 'bg-chart-4',
  SILVER: 'bg-muted-foreground',
  GOLD: 'bg-accent',
  DIAMOND: 'bg-[var(--color-cyan)]',
};

const categoryNames: Record<BadgeCategory, string> = {
  TOPIC: 'Topic Mastery',
  CONSISTENCY: 'Consistency',
  ACCURACY: 'Learning Accuracy',
};

// Advanced Badge Categories/Names for special filtering
const ADVANCED_BADGE_NAMES = new Set([
  'Ultimate Class Topper',
  'Revision Champion',
  'Subject Finisher',
  'Hat-Trick Hero',
  'Topic Marathoner'
]);

function getProgress(category: BadgeCategory, tier: BadgeTier, progress: StudentProgress | undefined) {
  if (!progress) return { current: 0, max: 1, label: '' };
  
  let current = 0;
  let max = 1;
  let label = '';

  if (category === 'TOPIC') {
    current = progress.topicsCompleted;
    if (tier === 'BRONZE') max = 1;
    else if (tier === 'SILVER') max = 5;
    else if (tier === 'GOLD') max = 10;
    else if (tier === 'DIAMOND') max = 25;
    label = `${current} / ${max} topics`;
  }
  else if (category === 'CONSISTENCY') {
    current = progress.streakDays;
    if (tier === 'BRONZE') max = 3;
    else if (tier === 'SILVER') max = 7;
    else if (tier === 'GOLD') max = 30;
    else if (tier === 'DIAMOND') max = 100;
    label = `${current} / ${max} days`;
  }
  else if (category === 'ACCURACY') {
    current = progress.topicsCompleted;
    const avg = Math.round(progress.avgScore);
    if (tier === 'BRONZE') max = 10;
    else if (tier === 'SILVER') max = 30;
    else if (tier === 'GOLD') max = 50;
    else if (tier === 'DIAMOND') max = 100;
    
    // Label shows both volume and current accuracy to explain the requirements
    label = `${current}/${max} topics (${avg}%)`;
  }

  return { current, max, label };
}

export default function BadgesPanel({ allBadges, earnedBadges, progress }: BadgesPanelProps) {
  const [selectedBadge, setSelectedBadge] = useState<EarnedBadge | null>(null);

  const earnedBadgeIds = new Set(earnedBadges.map((b) => b.badgeId));
  const categories: BadgeCategory[] = ['TOPIC', 'CONSISTENCY', 'ACCURACY'];

  const advancedBadges = allBadges.filter(b => ADVANCED_BADGE_NAMES.has(b.name));

  function getBadgesForCategory(cat: BadgeCategory) {
    return allBadges
      .filter((b) => b.category === cat && !ADVANCED_BADGE_NAMES.has(b.name))
      .sort((a, b) => TIER_ORDER[a.tier] - TIER_ORDER[b.tier]);
  }

  return (
    <Card className="flex flex-col h-full bg-muted border-border text-foreground border-l p-5 overflow-hidden shadow-sm relative">
      <div className="absolute inset-0 bg-gradient-to-br from-card via-transparent to-transparent pointer-events-none" />
      <div className="relative z-10 flex flex-col h-full">

        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-xl font-bold text-foreground tracking-wide">Your Badges</h2>
          <div className="bg-sidebar-accent text-sidebar-accent-foreground px-3 py-1 rounded-full text-sm font-bold border border-sidebar-border shadow-sm">
            {earnedBadgeIds.size} / {allBadges.length > 0 ? allBadges.length : 17} Earned
          </div>
        </div>

        <div className="flex-1 overflow-y-auto pr-1 space-y-8 custom-scrollbar">
          {categories.map((cat) => {
            const defs = getBadgesForCategory(cat);
            if (defs.length === 0) return null;

            return (
              <div key={cat} className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-muted-foreground tracking-widest uppercase">
                    {categoryNames[cat]}
                  </h3>
                </div>

                <div className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-4 gap-4">
                  {defs.map((badge) => {
                    const isEarned = earnedBadgeIds.has(badge.id);
                    const prog = getProgress(cat, badge.tier, progress);
                    const pct = Math.min(100, Math.round((Math.min(prog.current, prog.max) / prog.max) * 100));
                    const earnedBadge = earnedBadges.find(b => b.badgeId === badge.id);

                    return (
                      <div
                        key={badge.id}
                        onClick={() => setSelectedBadge(
                          isEarned && earnedBadge
                            ? { ...earnedBadge, description: badge.description, xpReward: badge.xp_reward, isEarned: true }
                            : { badgeId: 0, name: badge.name, category: badge.category, tier: badge.tier, earnedAt: '', description: badge.description, xpReward: badge.xp_reward, isEarned: false }
                        )}
                        className={`relative flex flex-col items-center rounded-2xl border py-4 px-1 gap-2 transition-all duration-200 cursor-pointer w-full min-w-[80px] ${
                          isEarned
                            ? 'bg-card border-primary/25 shadow-sm hover:shadow-md hover:-translate-y-0.5'
                            : 'bg-muted/60 border-border hover:border-muted-foreground/40 hover:shadow-sm'
                        }`}
                      >
                        {/* Earned green checkmark */}
                        {isEarned && (
                          <div className="absolute top-2 right-2 w-4 h-4 rounded-full bg-success border-2 border-card flex items-center justify-center z-10">
                            <span className="text-[8px] text-primary-foreground font-bold leading-none">✓</span>
                          </div>
                        )}

                        {/* Hexagon Badge — small size */}
                        <div className="flex-1 flex flex-col justify-center items-center w-full min-h-[0px] mb-1 mt-1">
                          <BadgeHexagon
                            tier={badge.tier}
                            category={badge.category}
                            name={badge.name}
                            isEarned={isEarned}
                            size="sm"
                          />
                        </div>

                        {/* Progress bar */}
                        <div className="w-full space-y-1 px-1 mt-auto">
                          <div className="flex justify-between items-center">
                            <span className="text-[8px] text-muted-foreground">{prog.label}</span>
                            <span className={`text-[8px] font-bold ${isEarned ? 'text-success' : 'text-muted-foreground'}`}>
                              {isEarned ? '✓ Earned' : `${pct}%`}
                            </span>
                          </div>
                          <div className="h-1.5 rounded-full bg-border overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${
                                isEarned ? 'bg-success' : TIER_PROGRESS_BAR_CLASS[badge.tier]
                              }`}
                              style={{ width: `${isEarned ? 100 : pct}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {/* SPECIAL ACHIEVEMENTS SECTION */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-accent tracking-widest uppercase flex items-center gap-2">
                <span>⭐</span> Special Achievements
              </h3>
            </div>
            <div className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-4 gap-4">
              {advancedBadges.map((badge: AllBadgeDef) => {
                const isEarned = earnedBadgeIds.has(badge.id);
                const earnedBadge = earnedBadges.find(b => b.badgeId === badge.id);
                return (
                  <div
                    key={badge.id}
                    onClick={() => setSelectedBadge(
                      isEarned && earnedBadge
                        ? { ...earnedBadge, description: badge.description, xpReward: badge.xp_reward, isEarned: true }
                        : { 
                            badgeId: 0, 
                            name: badge.name, 
                            category: badge.category, 
                            tier: badge.tier, 
                            description: badge.description, 
                            xpReward: badge.xp_reward, 
                            earnedAt: '', 
                            isEarned: false, 
                            requirement: '' // From DB
                          }
                    )}
                    className={`relative flex flex-col items-center rounded-2xl border py-4 px-1 gap-2 transition-all duration-200 cursor-pointer w-full min-w-[80px] ${
                      isEarned
                        ? 'bg-card border-accent/35 shadow-sm hover:shadow-md cursor-pointer hover:-translate-y-0.5'
                        : 'bg-muted/60 border-border'
                    }`}
                  >
                    {isEarned && (
                      <div className="absolute top-2 right-2 w-4 h-4 rounded-full bg-accent border-2 border-card flex items-center justify-center z-10">
                        <span className="text-[8px] text-accent-foreground font-bold leading-none">★</span>
                      </div>
                    )}
                    <div className="flex-1 flex flex-col justify-center items-center w-full mb-1 mt-1">
                      <BadgeHexagon
                        tier={badge.tier}
                        category={badge.category}
                        name={badge.name}
                        isEarned={isEarned}
                        size="sm"
                      />
                    </div>
                    <div className="w-full space-y-1 px-1 mt-auto">
                      <div className="flex justify-between items-center">
                        <span className="text-[8px] text-muted-foreground truncate max-w-[80px]">{badge.description}</span>
                        <span className={`text-[8px] font-bold ${isEarned ? 'text-accent' : 'text-muted-foreground'}`}>
                          {isEarned ? '★ Earned' : `+${badge.xp_reward} XP`}
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-border overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            isEarned ? 'bg-accent' : 'bg-muted-foreground/35'
                          }`}
                          style={{ width: isEarned ? '100%' : '0%' }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {allBadges.length === 0 && advancedBadges.length === 0 && (
            <div className="flex flex-col items-center justify-center h-32 text-muted-foreground text-sm">
              No badges available
            </div>
          )}
        </div>

        <AnimatePresence>
          {selectedBadge && (
            <BadgeModal
              isOpen={!!selectedBadge}
              onClose={() => setSelectedBadge(null)}
              badge={selectedBadge}
            />
          )}
        </AnimatePresence>
      </div>
    </Card>
  );
}
