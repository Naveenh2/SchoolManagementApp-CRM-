"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { checkParentDashboardAccessAction } from "@/features/auth/actions/parent-otp.action";

import { LogOut, Moon, Sun, Users, Loader2, CalendarDays, ShoppingBag } from "lucide-react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faLock } from "@fortawesome/free-solid-svg-icons";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import Link from "next/link";
import { useTheme } from "next-themes";
import { ParentDashboardButton } from "@/components/student/dashboard/ParentDashboardButton";

export function UserMenu({ variant = "student", avatarUrl, userName = "" }: { variant?: "student" | "staff"; avatarUrl?: string; userName?: string }) {
  const [parentDialogOpen, setParentDialogOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  const toggleTheme = () => {
    setTheme(isDark ? "light" : "dark");
  };

  const handleParentDashboardClick = () => {
    startTransition(async () => {
      const access = await checkParentDashboardAccessAction();
      if (access.hasAccess) {
        router.push("/parent/dashboard");
      } else {
        setParentDialogOpen(true);
      }
    });
  };

  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger className="outline-none focus:outline-none border-none rounded-full h-10 w-10 flex items-center justify-center">
          <Avatar className="h-10 w-10 border border-primary/20 cursor-pointer">
            <AvatarImage src={avatarUrl} />
            <AvatarFallback className="bg-primary/10 text-primary font-black text-sm">
              {userName.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2) || "?"}
            </AvatarFallback>
          </Avatar>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuItem onClick={toggleTheme}>
            {isDark ? (
              <>
                <Sun className="size-4" />
                Light mode
              </>
            ) : (
              <>
                <Moon className="size-4" />
                Dark mode
              </>
            )}
          </DropdownMenuItem>
          {variant === "student" && (
            <>
              {/* Mobile-only: Calendar & Shop (shown as buttons on desktop TopNav) */}
              <DropdownMenuSeparator className="md:hidden" />
              <DropdownMenuItem asChild className="md:hidden">
                <Link href="/student/calendar">
                  <CalendarDays className="size-4" />
                  Calendar
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator className="md:hidden" />
              <DropdownMenuItem asChild className="md:hidden">
                <Link href="/student/shop">
                  <ShoppingBag className="size-4" />
                  Shop
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator className="md:hidden" />
              {/* Always visible separator before Parent Dashboard */}
              <DropdownMenuSeparator className="hidden md:block" />
              <DropdownMenuItem
                onSelect={(e) => {
                  e.preventDefault();
                  if (!isPending) handleParentDashboardClick();
                }}
                disabled={isPending}
                className="flex w-full cursor-pointer items-center"
              >
                {isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Users className="size-4" />
                )}
                <span>Parent Dashboard</span>
                <FontAwesomeIcon icon={faLock} className="ml-auto h-3.5 w-3.5 text-muted-foreground" />
              </DropdownMenuItem>
              <DropdownMenuSeparator />
            </>
          )}

          <DropdownMenuItem asChild>
            <Link href="/logout" prefetch={false}>
              <LogOut className="size-4" />
              Logout
            </Link>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {variant === "student" && (
        <ParentDashboardButton 
          open={parentDialogOpen} 
          setOpen={setParentDialogOpen} 
        />
      )}
    </>
  );
}
