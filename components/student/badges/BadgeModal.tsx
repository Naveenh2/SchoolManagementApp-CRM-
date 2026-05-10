'use client';

import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import BadgeHexagon, { BadgeTier, BadgeCategory } from './BadgeHexagon';
import { Button } from '@/components/ui/button';

interface BadgeModalProps {
  isOpen: boolean;
  onClose: () => void;
  badge: {
    name: string;
    tier?: BadgeTier | null;
    category: BadgeCategory;
    earnedAt?: string;
    description?: string;
    xpReward?: number;
    isEarned?: boolean;
    requirement?: string;
  } | null;
}

const BadgeModal: React.FC<BadgeModalProps> = ({ isOpen, onClose, badge }) => {
  useEffect(() => {
    if (isOpen && badge && badge.isEarned !== false) {
      // Trigger confetti only for earned badges
      const duration = 3 * 1000;
      const animationEnd = Date.now() + duration;
      const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 100001 };
      const randomInRange = (min: number, max: number) => Math.random() * (max - min) + min;

      const interval: ReturnType<typeof setInterval> = setInterval(function() {
        const timeLeft = animationEnd - Date.now();
        if (timeLeft <= 0) return clearInterval(interval);
        const particleCount = 50 * (timeLeft / duration);
        confetti(Object.assign({}, defaults, { particleCount, origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 } }));
        confetti(Object.assign({}, defaults, { particleCount, origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 } }));
      }, 250);

      return () => clearInterval(interval);
    }
  }, [isOpen, badge]);

  if (!isOpen || !badge) return null;

  // Use portal to break out of any parent CSS transforms
  if (typeof window !== 'undefined') {
    return createPortal(
      (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
        >
          {/* Spotlight Effect */}
          <div className="absolute top-[-20%] left-1/2 -translate-x-1/2 w-full max-w-4xl h-[100%] bg-gradient-to-b from-white/10 via-white/5 to-transparent blur-[100px] pointer-events-none" />

          <motion.div
            className="relative flex flex-col items-center text-center z-10"
            initial={{ scale: 0.5, rotateY: -180, opacity: 0 }}
            animate={{ scale: 1, rotateY: 0, opacity: 1 }}
            exit={{ scale: 0.5, rotateY: 180, opacity: 0 }}
            transition={{ type: "spring", damping: 20, stiffness: 100 }}
          >
            <div className="mb-8 relative">
              {/* Glow behind badge */}
              <div className={`absolute inset-0 blur-3xl rounded-full opacity-40 animate-pulse ${
                badge.tier === 'DIAMOND' ? 'bg-cyan-400' : 
                badge.tier === 'GOLD' ? 'bg-amber-400' : 
                badge.tier === 'SILVER' ? 'bg-slate-300' : 
                badge.tier === 'BRONZE' ? 'bg-orange-600' : 'bg-indigo-500'
              }`} />
              
              <BadgeHexagon
                tier={badge.tier}
                category={badge.category}
                name={badge.name}
                isEarned={badge.isEarned !== false}
                size="xl"
              />
            </div>

            <div className="mb-8 max-w-md text-center">
              <h2 className="text-amber-400 font-bold tracking-widest uppercase text-sm md:text-base mb-2">
                {badge.isEarned !== false ? 'CONGRATULATIONS' : '🔒 Badge Locked'}
              </h2>
              <h1 className="text-white text-3xl md:text-5xl font-extrabold mb-4 drop-shadow-lg uppercase tracking-tight">
                {badge.isEarned !== false ? `${badge.name} Unlocked!` : badge.name}
              </h1>
              <p className="text-white/80 text-sm md:text-lg mb-4 leading-relaxed">
                {badge.description}
              </p>

              {!badge.isEarned && badge.requirement && (
                <div className="mb-6 p-4 bg-amber-400/10 border border-amber-400/30 rounded-xl">
                  <p className="text-amber-400 font-bold text-sm uppercase tracking-wider mb-1">Unlock Requirement:</p>
                  <p className="text-white text-base italic">&quot;{badge.requirement}&quot;</p>
                </div>
              )}

              {badge.earnedAt ? (
                <p className="text-white/50 text-xs mb-6">
                  Earned on {new Date(badge.earnedAt).toLocaleDateString()}
                </p>
              ) : (
                <p className="text-amber-300/80 text-xs mb-4 border border-amber-400/30 rounded-lg px-3 py-2 bg-amber-400/10">
                  ✨ Complete the requirement above to unlock this badge!
                </p>
              )}
              {badge.xpReward && (
                <div className="inline-block px-6 py-2 bg-white/10 rounded-full border border-white/20 text-white font-bold shadow-lg">
                  +{badge.xpReward} XP on unlock
                </div>
              )}
            </div>

            <Button
              onClick={onClose}
              className="px-10 py-7 rounded-full text-xl font-bold bg-card text-card-foreground hover:bg-muted transition-all hover:scale-105 shadow-lg shadow-primary/25"
            >
              {badge.isEarned !== false ? 'Continue Learning' : 'Got it!'}
            </Button>
          </motion.div>
        </motion.div>
      ),
      document.body
    );
  }
  return null;
};

export default BadgeModal;
