"use client";

import { Button } from "@/components/ui/button";
import { LayoutGrid, BookOpen, Dumbbell, Trophy, WalletCards, X, Notebook, Bot } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import { TourStep } from "@/components/tour/TourStep";

// 2. Move NavContent outside the main component
const NavContent = ({
  showLabel,
  pathname
}: {
  showLabel: boolean;
  pathname: string
}) => {
  const isActive = (path: string) => {
    if (path === "/student" || path === "/student/dashboard") {
      return pathname === "/student" || pathname === "/student/dashboard";
    }
    return pathname.startsWith(path);
  };

  const navItems = [
    { href: "/student/dashboard", icon: LayoutGrid, label: "Dashboard" },
    { href: "/student/learn", icon: BookOpen, label: "Learn" },
    { href: "/student/dharani-ai", icon: Bot, label: "Dharani AI" },
    { href: "/student/practice", icon: Dumbbell, label: "Practice" },
    { href: "/student/flashcard", icon: WalletCards, label: "Flashcard" },
    { href: "/student/leaderboard", icon: Trophy, label: "Leaderboard" },
    { href: "/student/notes", icon: Notebook, label: "Notes" },
  ];

  return (
    <div className="flex flex-col gap-3 p-3 pt-0">
      {navItems.map((item) => {
        const active = isActive(item.href);

        return (
          <TourStep key={item.href} target={item.label} placement="right" rounded="rounded-xl" className="w-full">
            <Link key={item.href} href={item.href} passHref>
              <Button
                variant={active ? "elevated" : "outline"}
                title={!showLabel ? item.label : undefined}
                className={[
                  " w-full py-6 rounded-xl shadow-sm cursor-pointer border-b-4 transition-all duration-200",
                  showLabel ? "justify-start px-8  gap-3" : "flex justify-center items-center",
                  active
                    ? "border-primary bg-primary text-primary-foreground shadow-sm hover:bg-primary/90"
                    : "border-2 border-b-4 border-border text-muted-foreground shadow-none hover:bg-muted hover:text-foreground",
                ].join(" ")}
              >
                <item.icon className={`w-5 h-5 shrink-0 ${!active && "opacity-70"} ${!showLabel && "ml-2"}`} />
                <span
                  className={[
                    "text-sm font-semibold whitespace-nowrap overflow-hidden transition-all duration-200",
                    showLabel ? "max-w-xs opacity-100" : "max-w-0 opacity-0",
                  ].join(" ")}
                >
                  {item.label}
                </span>
              </Button>
            </Link>
          </TourStep>
        );
      })}
    </div>
  );
};

export default function StudentSideNav({ mobileOnly = false }: { mobileOnly?: boolean }) {
  const pathname = usePathname();
  const [hovered, setHovered] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768) setMobileOpen(false);
    };
    window.addEventListener("resize", handleResize);

    // Event listener for mobile menu button in TopNav
    const handleMobileMenuOpen = () => setMobileOpen(true);
    window.addEventListener("open-mobile-sidebar", handleMobileMenuOpen);

    return () => {
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("open-mobile-sidebar", handleMobileMenuOpen);
    };
  }, []);

  return (
    <>
      {/* Empty gap to satisfy layout fragment, FAB removed as button is now inside TopNav */}

      {/* ── Mobile backdrop ── */}
      {mobileOpen && (
        <div
          className="md:hidden fixed inset-0 z-40 bg-foreground/30 backdrop-blur-sm"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* ── Mobile drawer ── */}
      <aside
        className={[
          "md:hidden fixed top-0 left-0 z-50 flex h-full w-64 flex-col border-r border-sidebar-border bg-sidebar shadow-xl transition-transform duration-300 ease-in-out",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
        ].join(" ")}
      >
        <div className="flex items-center justify-between border-b border-border px-4 py-4">
          <span className="text-base font-bold text-sidebar-foreground">Menu</span>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1.5 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        {/* Pass pathname as a prop now */}
        <NavContent showLabel pathname={pathname} />
      </aside>

      {/* ── Desktop sidebar — hidden when mobileOnly (e.g. learning pages) ── */}
      {!mobileOnly && (
        <aside
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          className={[
            "z-100 sticky top-0 hidden h-full flex-col border-r border-sidebar-border bg-sidebar shadow-lg transition-all duration-300 ease-in-out md:flex",
            hovered ? "w-56 lg:w-60" : "w-18",
          ].join(" ")}
        >
          <div className="h-6 shrink-0" />
          <NavContent showLabel={hovered} pathname={pathname} />
        </aside>
      )}
    </>
  );
}