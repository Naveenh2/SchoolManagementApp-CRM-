"use client";

import { useTransition, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { buyAvatar, selectAvatar } from "./shop.actions";
import { buyStreakFreezes } from "./streak-freeze.actions";
import { Zap, ShoppingBag, CheckCircle2 } from "lucide-react";
import confetti from "canvas-confetti";
import { AvatarCard, DefaultCard } from "@/components/shop/AvatarCard";
import { StreakFreezeBanner } from "@/components/shop/StreakFreezeBanner";
import { StreakFreezeShopDialog } from "@/components/shop/StreakFreezeShopDialog";
import { ShopHero } from "@/components/shop/ShopHero";
import {
  AvatarData,
  RARITY_CONFIG,
  CARD_BASE,
  CARD_SURFACE,
  BORDER_SUBTLE,
  TEXT_MUTED,
  getGender,
} from "./shop.config";

interface ShopClientProps {
  avatars: AvatarData[];
  ownedAvatarIds: string[];
  selectedAvatarId?: string;
  totalXp: number;
  userId: number;
  userName: string;
  streakFreezeOwned: number;
}


export default function ShopClient({
  avatars,
  ownedAvatarIds,
  selectedAvatarId,
  totalXp,
  userId,
  userName,
  streakFreezeOwned,
}: ShopClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [optimisticOwned, setOptimisticOwned] = useState<string[]>(ownedAvatarIds);
  const [optimisticSelected, setOptimisticSelected] = useState<string | undefined>(selectedAvatarId);
  const [optimisticXp, setOptimisticXp] = useState(totalXp);
  const [optimisticStreakFreezes, setOptimisticStreakFreezes] = useState(streakFreezeOwned);
  const [streakFreezeDialogOpen, setStreakFreezeDialogOpen] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "bought" | "equipped" } | null>(null);
  const [genderFilter, setGenderFilter] = useState<"all" | "boy" | "girl">("all");
  const [activeTab, setActiveTab] = useState<string>("MY_COLLECTION");

  const showToast = useCallback((message: string, type: "bought" | "equipped") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  }, []);

  const handleBuy = (id: string, name: string, price: number) => {
    if (optimisticXp < price) {
      showToast(`🔥 Need ${price - optimisticXp} more XP!`, "equipped");
      return;
    }
    setOptimisticOwned((prev) => [...prev, id]);
    setOptimisticXp((prev) => prev - price);
    startTransition(async () => {
      try {
        const res = await buyAvatar(userId, id);
        if (res.success) {
          showToast(`🌟 You unlocked ${name}!`, "bought");
          confetti({ particleCount: 180, spread: 90, origin: { y: 0.5 }, colors: ["#FFD700", "#FFA500", "#FF6B6B", "#c084fc"], zIndex: 9999 });
        }
      } catch (e: unknown) {
        const error = e instanceof Error ? e : new Error(String(e));
        setOptimisticOwned((prev) => prev.filter((x) => x !== id));
        setOptimisticXp((prev) => prev + price);
        showToast(error.message || "Purchase failed.", "equipped");
      }
    });
  };

  const handleSelect = (id: string | null, name: string) => {
    setOptimisticSelected(id ?? undefined);
    startTransition(async () => {
      try {
        await selectAvatar(userId, id);
        showToast(id ? `📸 Now wearing ${name}!` : "Switched to default!", "equipped");
        confetti({ particleCount: 80, spread: 55, origin: { y: 0.6 }, colors: ["#22c55e", "#3b82f6", "#a855f7"], zIndex: 9999 });
        router.refresh();
      } catch (e: unknown) {
        const error = e instanceof Error ? e : new Error(String(e));
        setOptimisticSelected(selectedAvatarId);
        showToast(error.message || "Failed to equip.", "equipped");
      }
    });
  };

  const handleBuyStreakFreeze = (quantity: number) => {
    if (optimisticXp < quantity * 100) {
      showToast(`🔥 Need ${quantity * 100 - optimisticXp} more XP!`, "equipped");
      return;
    }
    const newTotal = Math.min(optimisticStreakFreezes + quantity, 5);
    const actualQuantity = newTotal - optimisticStreakFreezes;
    setOptimisticStreakFreezes(newTotal);
    setOptimisticXp((prev) => prev - actualQuantity * 100);
    setStreakFreezeDialogOpen(false);
    startTransition(async () => {
      try {
        const res = await buyStreakFreezes(userId, actualQuantity);
        if (res.success) {
          showToast(`❄️ Bought ${actualQuantity} streak freeze${actualQuantity > 1 ? "s" : ""}!`, "bought");
          confetti({ particleCount: 150, spread: 80, origin: { y: 0.5 }, colors: ["#0ea5e9", "#06b6d4", "#3b82f6", "#1e40af"], zIndex: 9999 });
        }
      } catch (e: unknown) {
        const error = e instanceof Error ? e : new Error(String(e));
        setOptimisticStreakFreezes(streakFreezeOwned);
        setOptimisticXp(totalXp);
        showToast(error.message || "Purchase failed.", "equipped");
      }
    });
  };

  const ownedSet = new Set(optimisticOwned);
  const selectedAvatar = avatars.find((a) => a.id === optimisticSelected);

  return (
    <div className="space-y-4 pb-16 relative">

      {/* ── Toast ── */}
      {toast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-200 animate-in slide-in-from-top-4 fade-in duration-300 max-w-sm w-full px-4">
          <div className={`px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-3
            ${toast.type === "bought"
              ? "bg-linear-to-r from-amber-500 to-orange-500 text-white"
              : "bg-linear-to-r from-violet-600 to-blue-600 text-white"}`}>
            {toast.type === "bought"
              ? <Zap className="w-4 h-4 fill-white text-white shrink-0" />
              : <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={2.5} />}
            <span className="tracking-tight text-xs font-bold">{toast.message}</span>
          </div>
        </div>
      )}

      {/* ── Hero Banner ── */}
      <ShopHero
        selectedAvatar={selectedAvatar}
        optimisticXp={optimisticXp}
        userName={userName}
      />

      {/* ── Streak Freeze Banner (Full Width) ── */}
      <StreakFreezeBanner
        owned={optimisticStreakFreezes}
        onBuy={() => setStreakFreezeDialogOpen(true)}
        isPending={isPending}
        totalXp={optimisticXp}
      />

      {/* ── Streak Freeze Purchase Dialog ── */}
      <StreakFreezeShopDialog
        open={streakFreezeDialogOpen}
        owned={optimisticStreakFreezes}
        totalXp={optimisticXp}
        isPending={isPending}
        onBuy={handleBuyStreakFreeze}
        onOpenChange={setStreakFreezeDialogOpen}
      />

      {/* ── Tabs + Gender Filter ── */}
      <div className="flex flex-col gap-2">

        {/* Rarity tabs — horizontal scroll on mobile */}
        <div className="overflow-x-auto pb-1 -mx-1 px-1 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
          <div className="flex gap-1.5 w-max sm:w-auto sm:flex-wrap">
          {([
            {
              id: "MY_COLLECTION",
              label: "My Collection",
              icon: ShoppingBag,
              count: ownedSet.size + 1,
              activeCls: `bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 border-gray-900 dark:border-gray-100 shadow-md`,
              countCls: "bg-white/15 dark:bg-black/10 text-white dark:text-gray-700",
              inactiveCls: `${CARD_BASE} border-border ${TEXT_MUTED} hover:text-foreground/80 shadow-sm hover:shadow`,
              inactiveCountCls: `bg-muted ${TEXT_MUTED}`,
            },
            ...(["COMMON", "RARE", "EPIC", "LEGENDARY"] as const).map((r) => ({
              id: r,
              label: RARITY_CONFIG[r].label,
              icon: RARITY_CONFIG[r].icon,
              count: avatars.filter((a) => a.rarity === r).length,
              activeCls: `bg-linear-to-r ${RARITY_CONFIG[r].tabActiveGrad} text-white border-transparent shadow-md`,
              countCls: "bg-white/25 text-white",
              inactiveCls: `${CARD_BASE} ${RARITY_CONFIG[r].inactiveTab} border-b-2 hover:shadow-sm`,
              inactiveCountCls: RARITY_CONFIG[r].inactiveCount,
            })),
          ] as const).map((tab) => {
            const isActive = activeTab === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`
                  flex items-center gap-2 px-4 py-2 rounded-xl border-2 text-xs sm:text-[13px] font-black tracking-tight
                  transition-all duration-200 cursor-pointer
                  ${isActive ? `${tab.activeCls} scale-105` : tab.inactiveCls}
                `}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
                <span className={`text-[10px] px-1.5 py-0.5 rounded-lg font-black shrink-0 ${isActive ? tab.countCls : tab.inactiveCountCls}`}>
                  {tab.count}
                </span>
              </button>
            );
          })}
          </div>
        </div>

        {/* Gender filter */}
        <div className={`flex self-start ${CARD_SURFACE} p-1 rounded-xl border ${BORDER_SUBTLE} gap-0.5 shrink-0`}>
          {(["all", "boy", "girl"] as const).map((g) => (
            <button
              key={g}
              onClick={() => setGenderFilter(g)}
              className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all duration-150 cursor-pointer
                ${genderFilter === g
                  ? `${CARD_BASE} text-violet-600 dark:text-violet-400 shadow-sm`
                  : `${TEXT_MUTED} hover:text-gray-700 dark:hover:text-gray-200`}`}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      {/* ── Grid ── */}
      <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
        {activeTab === "MY_COLLECTION" ? (
          (() => {
            const owned = avatars.filter((a) => ownedSet.has(a.id));
            const filtered = genderFilter === "all"
              ? owned
              : owned.filter((a) => getGender(a.imageUrl) === genderFilter || getGender(a.imageUrl) === "other");
            const showDefault = genderFilter === "all";
            return (
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8 gap-2">
                {showDefault && (
                  <DefaultCard
                    isSelected={!optimisticSelected}
                    isPending={isPending}
                    userName={userName}
                    onSelect={handleSelect}
                  />
                )}
                {filtered.map((avatar) => (
                  <AvatarCard
                    key={avatar.id}
                    avatar={avatar}
                    isOwned
                    isSelected={optimisticSelected === avatar.id}
                    canAfford
                    isPending={isPending}
                    onBuy={handleBuy}
                    onSelect={handleSelect}
                    optimisticXp={optimisticXp}
                  />
                ))}
                {filtered.length === 0 && (
                  <div className={`col-span-full py-16 ${CARD_SURFACE} rounded-2xl border-2 border-dashed ${BORDER_SUBTLE} flex flex-col items-center justify-center gap-3 text-center`}>
                    <div className={`w-12 h-12 rounded-2xl ${CARD_BASE} border-2 ${BORDER_SUBTLE} flex items-center justify-center shadow-sm`}>
                      <ShoppingBag className={`w-6 h-6 ${TEXT_MUTED}`} />
                    </div>
                    <p className={`${TEXT_MUTED} font-bold text-xs max-w-xs`}>No {genderFilter} avatars in your collection yet.</p>
                  </div>
                )}
              </div>
            );
          })()
        ) : (
          (() => {
            const rarity = activeTab as keyof typeof RARITY_CONFIG;
            let list = avatars
              .filter((a) => a.rarity === rarity)
              .sort((a, b) => {
                const na = a.name.replace(/^(Boy |Girl )/, "");
                const nb = b.name.replace(/^(Boy |Girl )/, "");
                return na.localeCompare(nb) || a.name.localeCompare(b.name);
              });
            if (genderFilter !== "all") {
              list = list.filter((a) => getGender(a.imageUrl) === genderFilter || getGender(a.imageUrl) === "other");
            }
            return list.length > 0 ? (
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8 gap-2">
                {list.map((avatar) => (
                  <AvatarCard
                    key={avatar.id}
                    avatar={avatar}
                    isOwned={ownedSet.has(avatar.id)}
                    isSelected={optimisticSelected === avatar.id}
                    canAfford={optimisticXp >= avatar.priceXP}
                    isPending={isPending}
                    onBuy={handleBuy}
                    onSelect={handleSelect}
                    optimisticXp={optimisticXp}
                  />
                ))}
              </div>
            ) : (
              <div className={`py-16 ${CARD_SURFACE} rounded-2xl border-2 border-dashed ${BORDER_SUBTLE} flex flex-col items-center justify-center gap-3 text-center`}>
                <div className={`w-12 h-12 rounded-2xl ${CARD_BASE} border-2 ${BORDER_SUBTLE} flex items-center justify-center shadow-sm`}>
                  <ShoppingBag className={`w-6 h-6 ${TEXT_MUTED}`} />
                </div>
                <p className={`${TEXT_MUTED} font-bold text-xs max-w-xs`}>
                  {genderFilter !== "all" ? `No ${genderFilter} avatars here.` : "Check back later!"}
                </p>
              </div>
            );
          })()
        )}
      </div>
    </div>
  );
}
