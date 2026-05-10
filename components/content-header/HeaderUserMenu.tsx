"use client";

import Link from "next/link";
import { useTheme } from "next-themes";
import { LogOut, Moon, Sun } from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { ContentHeaderUserProps } from "@/types/content-header.types";

type HeaderUserMenuProps = ContentHeaderUserProps;

function ThemeAndLogoutMenuItems(): React.ReactElement {
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  const toggleTheme = () => {
    setTheme(isDark ? "light" : "dark");
  };

  return (
    <>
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
      <DropdownMenuItem asChild>
        <Link href="/logout">
          <LogOut className="size-4" />
          Logout
        </Link>
      </DropdownMenuItem>
    </>
  );
}

export function HeaderUserMenu({
  userInitials = "U",
}: HeaderUserMenuProps): React.ReactElement {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="rounded-full focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
          aria-label="User menu"
        >
          <Avatar className="size-8">
            <AvatarFallback className="bg-primary text-primary-foreground text-xs font-medium">
              {userInitials}
            </AvatarFallback>
          </Avatar>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <ThemeAndLogoutMenuItems />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
