'use client';

import React from 'react';
import { Book, Target, Flame, Lock, Trophy } from 'lucide-react';
import { motion } from 'framer-motion';

export type BadgeTier = 'BRONZE' | 'SILVER' | 'GOLD' | 'DIAMOND';
export type BadgeCategory = 'TOPIC' | 'ACCURACY' | 'CONSISTENCY';

interface BadgeCardProps {
  tier?: BadgeTier | null;
  category: BadgeCategory;
  name: string;
  isEarned: boolean;
  onClick?: () => void;
  size?: 'sm' | 'md' | 'xl';
}

const getGradient = (tier: BadgeTier | undefined | null, category: BadgeCategory) => {
  switch (tier) {
    case 'BRONZE':
      return 'linear-gradient(135deg, #CD7F32, #a97142)';
    case 'SILVER':
      return 'linear-gradient(135deg, #C0C0C0, #8f8f8f)';
    case 'GOLD':
      return 'linear-gradient(135deg, #FFD700, #e6c200)';
    case 'DIAMOND':
      return 'linear-gradient(135deg, #00BFFF, #0077ff)';
    default:
      if (category === 'TOPIC') return 'linear-gradient(135deg, #3b82f6, #2563eb)';
      return 'linear-gradient(135deg, #6366f1, #4f46e5)'; // Default indigo
  }
};

const getIcon = (category: BadgeCategory, isLarge: boolean, isSmall: boolean) => {
  const sizeClass = isLarge ? "w-10 h-10 mb-2" : isSmall ? "w-3 h-3 mb-0.5" : "w-5 h-5 mb-1";
  switch (category) {
    case 'TOPIC':
      return <Book className={`${sizeClass} text-white drop-shadow-md`} />;
    case 'ACCURACY':
      return <Target className={`${sizeClass} text-white drop-shadow-md`} />;
    case 'CONSISTENCY':
      return <Flame className={`${sizeClass} text-white drop-shadow-md`} />;
    default:
      return <Trophy className={`${sizeClass} text-white drop-shadow-md`} />;
  }
};

export default function BadgeHexagon({
  tier,
  name,
  category,
  isEarned,
  onClick,
  size = 'md',
}: BadgeCardProps) {
  const gradient = getGradient(tier, category);
  const isLarge = size === 'xl';
  const isSmall = size === 'sm';

  return (
    <motion.div
      drag={!isLarge}
      dragTransition={{ bounceStiffness: 600, bounceDamping: 20 }}
      whileDrag={{ scale: 1.1, zIndex: 100 }}
      onClick={isEarned ? onClick : undefined}
      className={`relative flex items-center justify-center transition-all duration-300 mx-auto select-none ${
        isLarge ? 'w-48 h-48' : isSmall ? 'w-16 h-16' : 'w-[100px] h-[100px]'
      } ${
        isEarned 
          ? 'cursor-pointer hover:scale-105 active:scale-95 drop-shadow-lg' 
          : 'grayscale opacity-40 cursor-not-allowed'
      }`}
    >
      {/* Hexagon Shape */}
      <div
        className="absolute inset-0 flex flex-col items-center justify-center p-2 box-border"
        style={{
          clipPath: 'polygon(25% 5%, 75% 5%, 100% 50%, 75% 95%, 25% 95%, 0% 50%)',
          background: gradient,
        }}
      >
        {/* Inner glass highlight */}
        <div className="absolute inset-0 bg-gradient-to-br from-white/40 via-transparent to-black/30 pointer-events-none mix-blend-overlay" />
        
        {/* Shine overlay top-left */}
        <div className="absolute -top-1/2 -left-1/2 w-full h-full bg-gradient-to-br from-white/60 to-transparent rotate-45 pointer-events-none mix-blend-overlay" />
        
        {/* Subtle Outer Glow for Earned */}
        {isEarned && (
          <div className={`absolute pointer-events-none ring-white/30 ${isLarge ? 'inset-[4px] ring-4' : isSmall ? 'inset-[1px] ring-1' : 'inset-[2px] ring-2'}`} 
               style={{ clipPath: 'polygon(25% 5%, 75% 5%, 100% 50%, 75% 95%, 25% 95%, 0% 50%)' }} />
        )}

        {/* Content */}
        <div className="relative z-10 flex flex-col items-center justify-center text-center w-full px-1">
          {isEarned ? (
            <>
              {getIcon(category, isLarge, isSmall)}
              <span className={`${isLarge ? 'text-xl mt-1' : isSmall ? 'text-[7px] mt-0.5' : 'text-[11px] mt-0.5'} font-semibold text-white leading-tight tracking-wide drop-shadow-lg text-balance`}>
                {name}
              </span>
            </>
          ) : (
            <>
              <Lock className={`${isLarge ? 'w-10 h-10 mb-2' : isSmall ? 'w-3 h-3 mb-0.5' : 'w-5 h-5 mb-1'} text-white/80 drop-shadow-lg`} />
              <span className={`${isLarge ? 'text-xl mt-1' : isSmall ? 'text-[7px] mt-0.5' : 'text-[10px] mt-0.5'} font-semibold text-white/80 leading-tight tracking-wide drop-shadow-sm text-balance`}>
                {name}
              </span>
            </>
          )}
        </div>
      </div>
    </motion.div>
  );
}
