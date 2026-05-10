"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, Target, ShoppingBag, Menu } from "lucide-react";
import { SearchModal } from "@/components/student/dashboard/SearchModal";
import { UserMenu } from "@/components/student/dashboard/UserMenu";
import { Button } from "@/components/ui/button";
import TypographySettingsModal from "@/components/student/typography/TypographySettingsModal";
import { TourStep } from "@/components/tour/TourStep";
import { TopNavXpBadge } from "@/components/dashboard/XpBadge";

function getAccuracyColor(accuracy: number): string {
  if (accuracy <= 25) return "text-red-500";
  if (accuracy <= 50) return "text-orange-500";
  if (accuracy <= 75) return "text-yellow-500";
  return "text-green-500";
}

type TopNavStaffProps = {
  variant: "staff";
  schoolName: string;
  logoUrl: string | null;
  homeHref: string;
  subtitle?: string;
  userName: string;
  avatarUrl?: string;
  /** Show the mobile hamburger menu button (for roles that have a mobile sidebar). Default: false */
  showMobileMenu?: boolean;
};

type TopNavStudentProps = {
  variant: "student";
  schoolName: string;
  logoUrl: string | null;
  homeHref?: string;
  overallAccuracy?: number | null;
  totalXp?: number;
  avatarUrl?: string;
  userName: string;
  /** Show the mobile hamburger menu button (for roles that have a mobile sidebar). Default: false */
  showMobileMenu?: boolean;
};

export type TopNavProps = TopNavStaffProps | TopNavStudentProps;

export default function TopNav(props: TopNavProps) {
  const { schoolName, logoUrl, homeHref = "/student/dashboard", showMobileMenu = false } = props;

  const [typoOpen, setTypoOpen] = useState(false);
  const pathname = usePathname();
  const showTypography = pathname?.startsWith("/student/learn/learning") ?? false;

  const handleOpenMobileSidebar = () => {
    window.dispatchEvent(new CustomEvent("open-mobile-sidebar"));
  };
  
  return (
    <>
      <div className="flex justify-between w-full px-3 sm:px-8 py-3 items-center fixed z-40 top-0 shadow-md bg-card gap-2 sm:gap-0">
        <div className="flex items-center gap-2 sm:gap-4 min-w-0 shrink">
          {/* Hamburger — mobile only, shown only for roles that have a mobile sidebar */}
          {showMobileMenu && (
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={handleOpenMobileSidebar}
              className="md:hidden flex items-center justify-center rounded-lg p-1.5 text-foreground hover:bg-muted transition-colors shrink-0"
            >
              <Menu className="h-5 w-5" />
            </button>
          )}
          <Link
            href={homeHref}
            className="logo-container flex min-w-0 items-center gap-2 sm:gap-3 cursor-pointer shrink"
          >
            {logoUrl ? (
              /* White-label school: show their logo + school name */
              <>
                <Image
                  src={logoUrl}
                  width={32}
                  height={32}
                  alt={schoolName}
                  className="object-contain rounded shrink-0 hidden sm:block"
                />
                <span className="font-extrabold text-foreground text-sm sm:text-xl capitalize truncate">
                  {schoolName}
                </span>
              </>
            ) : schoolName === "Prepdha" ? (
              /* Prepdha platform default: show the full Prepdha logo PNG */
              <Image
                src="/prepdha-logo.png"
                width={120}
                height={36}
                alt="Prepdha"
                className="object-contain shrink-0 h-8 w-auto"
              />
            ) : (
              <span className="font-extrabold text-foreground text-sm sm:text-xl capitalize truncate">
                {schoolName}
              </span>
            )}
          </Link>
        </div>
        <div className="min-w-0 flex-1 flex justify-center px-2 sm:px-4">
          {props.variant !== "staff" && (
            /* Desktop only: full search bar */
            <TourStep
              target="Search"
              placement="bottom"
              rounded="rounded-full"
              className="hidden sm:flex w-full max-w-150"
            >
              <SearchModal />
            </TourStep>
          )}
        </div>
        <div className="flex shrink-0 gap-2 items-center sm:gap-4">
          {props.variant === "student" && (
            <>
              <div className="hidden md:flex items-center gap-4">
                <TourStep target="Calendar" placement="bottom" rounded="rounded-full">
                  <Link href={pathname === "/student/calendar" ? "/student/dashboard" : "/student/calendar"}>
                    <Button
                      variant="outline"
                      className="rounded-full font-extrabold gap-2 bg-card cursor-pointer"
                    >
                      <CalendarDays className="w-4 h-4" />
                    </Button>
                  </Link>
                </TourStep>
                <TourStep target="Shop" placement="bottom" rounded="rounded-full">
                  <Link href="/student/shop">
                      <Button
                        variant="outline"
                        size="icon"
                        className="rounded-full font-extrabold gap-2 bg-card cursor-pointer"
                        title="Shop"
                      >
                          <ShoppingBag className="w-5 h-5" />
                      </Button>
                  </Link>
                </TourStep>
                <TourStep target="XP" placement="bottom" rounded="rounded-full">
                  <TopNavXpBadge totalXp={props.totalXp ?? 0} />
                </TourStep>
                <TourStep target="Accuracy" placement="bottom" rounded="rounded-full">
                  <Button
                    variant="outline"
                    className={`${getAccuracyColor(props.overallAccuracy ?? 0)} rounded-full font-extrabold gap-2 bg-card cursor-pointer`}
                  >
                    <Target className={`w-2 h-2 ${getAccuracyColor(props.overallAccuracy ?? 0)}`} />
                    {props.overallAccuracy ?? 0}%
                  </Button>
                </TourStep>
              </div>
              {showTypography ? (
                <Button
                  variant="outline"
                  onClick={() => setTypoOpen(true)}
                  className="text-muted-foreground rounded-full font-extrabold px-2 bg-card cursor-pointer"
                >
                  Aa
                </Button>
              ) : null}
            </>
          )}
          {/* Mobile-only search icon — sits right beside the avatar */}
          {props.variant !== "staff" && (
            <div className="flex sm:hidden">
              <SearchModal iconOnly />
            </div>
          )}
          <UserMenu variant={props.variant} userName={props.userName} avatarUrl={props.avatarUrl} />
        </div>
      </div>
      {showTypography ? <TypographySettingsModal open={typoOpen} setOpen={setTypoOpen} /> : null}
    </>
  );
}
