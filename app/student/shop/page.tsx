import { getAuthUser } from "@/lib/auth";
import { getAvatars, getUserAvatars, getStudentXp } from "@/features/shop/shop.actions";
import { getStudentStreakFreezes } from "@/features/shop/streak-freeze.actions";
import { getStudentAvatar } from "@/features/student/actions/student.action";
import ShopClient from "@/features/shop/ShopClient";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function ShopPage() {
  const authUser = await getAuthUser();
  if (!authUser) redirect("/login");

  const [avatars, userPurchases, totalXp, { avatarId, name }, streakFreezeOwned] = await Promise.all([
    getAvatars(),
    getUserAvatars(authUser.userId),
    getStudentXp(authUser.userId),
    getStudentAvatar(authUser.userId),
    getStudentStreakFreezes(authUser.userId),
  ]);

  const ownedAvatarIds = userPurchases.map((p) => p.avatar_id);
  const selectedAvatarId = avatarId ?? undefined;
  const userName = name || "Student";

  return (
    <div className="h-full min-h-0 w-full overflow-x-hidden overflow-y-auto focus:outline-none focus-visible:outline-none">
      <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 md:px-8 lg:px-10 xl:px-12">
        <div className="mb-6">
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-black text-gray-800 dark:text-gray-100 tracking-tight">Shop</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1 font-medium">
            Spend XP to unlock avatars, customise your profile, and grab streak freezes to protect your streak!
          </p>
        </div>
        <ShopClient
          avatars={JSON.parse(JSON.stringify(avatars))}
          ownedAvatarIds={ownedAvatarIds}
          selectedAvatarId={selectedAvatarId}
          totalXp={totalXp}
          userId={authUser.userId}
          userName={userName}
          streakFreezeOwned={streakFreezeOwned}
        />
      </div>
    </div>
  );
}