"use client";

import { useEffect, useState, useRef, Suspense } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Zap } from "lucide-react";

// Global helper to trigger the top-right XP floating animation ANYWHERE from client-side code!
export const triggerXpAnimation = (amount: number) => {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("xp-gained", { detail: amount }));
  }
};

function TopNavXpBadgeInner({ totalXp }: { totalXp: number }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  
  const xpGainedParam = searchParams.get("xpGained");
  const parsedXpGained = xpGainedParam ? parseInt(xpGainedParam, 10) : 0;
  
  const [animatedGained, setAnimatedGained] = useState(0);
  const [showAnimation, setShowAnimation] = useState(false);
  
  // Safely initialize the UI already dropped by the exact amount of XP gained so it doesn't flash the final value!
  const [optimisticXp, setOptimisticXp] = useState(() => Math.max(0, totalXp - parsedXpGained));
  
  // Track server updates. Only accept new server totals if the value actually changes, and we aren't mid-animation!
  const [prevTotalXp, setPrevTotalXp] = useState(totalXp);
  if (totalXp !== prevTotalXp) {
      setPrevTotalXp(totalXp);
      if (!showAnimation) {
          setOptimisticXp(totalXp);
      }
  }

  const [isPunching, setIsPunching] = useState(false);
  const badgeRef = useRef<HTMLButtonElement>(null);
  const [targetPos, setTargetPos] = useState({ top: "10%", left: "75%", startTop: "calc(10% + 60px)" }); 

  // Single unified controller engine
  const executeAnimation = (amount: number) => {
      setAnimatedGained(amount);
      
      if (badgeRef.current) {
         const rect = badgeRef.current.getBoundingClientRect();
         setTargetPos({
             top: `${rect.top + rect.height / 2}px`,
             left: `${rect.left + rect.width / 2}px`,
             startTop: `${rect.top + rect.height / 2 + 60}px`,
         });
      }
      
      setShowAnimation(true);
      
      // Schedule updating the badge value exactly when the animation reaches it
      setTimeout(() => {
        setShowAnimation(false);
        setIsPunching(true);
        
        // Optimistically bump the current count forward by the animation's payload amount
        setOptimisticXp(prev => prev + amount);
      }, 2500); 
      
      setTimeout(() => setIsPunching(false), 2900); 
  };

  // Watcher 1: URL Parameters (For Auth Redirects / Page Loads)
  const initializedRef = useRef(false);
  useEffect(() => {
    if (parsedXpGained > 0 && !initializedRef.current) {
      initializedRef.current = true;
      const params = new URLSearchParams(searchParams.toString());
      params.delete("xpGained");
      const newQuery = params.toString() ? `?${params.toString()}` : "";
      router.replace(`${pathname}${newQuery}`, { scroll: false });
      
      setTimeout(() => {
        executeAnimation(parsedXpGained);
      }, 0);
    }
  }, [parsedXpGained, pathname, router, searchParams]);

  // Watcher 2: Custom Client Events (For in-app actions, like answering a flashcard)
  useEffect(() => {
    const handleXpGained = (e: Event) => {
      const customEvent = e as CustomEvent<number>;
      const amount = customEvent.detail;
      if (amount > 0) {
        executeAnimation(amount);
      }
    };

    window.addEventListener("xp-gained", handleXpGained);
    return () => window.removeEventListener("xp-gained", handleXpGained);
  }, [totalXp]);

  return (
    <>
      <Button 
         ref={badgeRef}
         variant="outline" 
         className={`text-accent rounded-full font-extrabold gap-2 cursor-pointer transition-all duration-[400ms] relative ${isPunching ? 'scale-125 shadow-lg shadow-yellow-500/40 bg-yellow-100 text-yellow-600 border-yellow-300 z-[110]' : 'scale-100 bg-card z-0'}`}
      >
        <Zap className={`w-4 h-4 transition-colors duration-300 ${isPunching ? 'fill-yellow-500 text-yellow-500' : 'fill-accent'}`} />
        <span className="whitespace-nowrap">
           {optimisticXp} XP 
        </span>
      </Button>

      <AnimatePresence>
        {showAnimation && (
          <motion.div
            className="fixed z-[9999] pointer-events-none origin-center"
            initial={{ 
               top: targetPos.startTop, 
               left: targetPos.left, 
               x: "-50%", 
               y: "-50%",
               scale: 0,
               opacity: 0,
            }}
            animate={{ 
               top: [targetPos.startTop, targetPos.startTop, targetPos.startTop, targetPos.top],
               left: [targetPos.left, targetPos.left, targetPos.left, targetPos.left],
               x: ["-50%", "-50%", "-50%", "-50%"],
               y: ["-50%", "-50%", "-50%", "-50%"],
               scale: [0, 1, 1, 0.1],
               opacity: [0, 1, 1, 0],
            }}
            transition={{ 
               duration: 2.5, 
               times: [0, 0.1, 0.6, 1], // Flight time is 40% (1.0s), making it 'a little slow'
               ease: "easeInOut"
            }}
          >
            <div className="bg-gradient-to-br from-yellow-400 to-amber-600 text-white font-bold px-3 py-1.5 rounded-full flex items-center gap-1.5 shadow-[0_0_20px_rgba(251,191,36,0.6)] border border-yellow-200">
               <Zap className="text-yellow-100 fill-yellow-100 w-4 h-4 animate-pulse" />
               <span className="text-lg whitespace-nowrap">+{animatedGained} XP</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export function TopNavXpBadge({ totalXp }: { totalXp: number }) {
  return (
    <Suspense fallback={
      <Button variant="outline" className="text-accent rounded-full font-extrabold gap-2 bg-card cursor-pointer">
        <Zap className="w-4 h-4 fill-accent" />
        {totalXp} XP
      </Button>
    }>
      <TopNavXpBadgeInner totalXp={totalXp} />
    </Suspense>
  );
}
