"use client";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { LayoutDashboard, Users, BarChart3, Settings, X, BookOpen } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";

const NavContent = ({
  showLabel,
  pathname,
  basePath,
  role,
}: {
  showLabel: boolean;
  pathname: string;
  basePath: string;
  role: string;
}) => {
  const isActive = (path: string) => {
    if (path === basePath) {
      return pathname === basePath || pathname === `${basePath}/dashboard`;
    }
    return pathname === path || pathname.startsWith(path + "/");
  };

  const navItems = [
    { href: basePath, icon: LayoutDashboard, label: "Dashboard" },
    { href: `${basePath}/students`, icon: Users, label: "Students" },
    { href: `${basePath}/contentManagement`, icon: BookOpen, label: "Books" },
    ...(role === "principal"
      ? [{ href: `${basePath}/teachers`, icon: Users, label: "Teachers" }]
      : []),
    { href: `${basePath}/reports`, icon: BarChart3, label: "Reports" },
    { href: `${basePath}/settings`, icon: Settings, label: "Settings" },
  ];

  return (
    <div className="flex flex-col gap-3 p-3 pt-0">
      {navItems.map((item) => {
        const active = isActive(item.href);

        return (
          <Link key={item.href} href={item.href}>
            <Button
              variant={active ? "default" : "outline"}
              title={!showLabel ? item.label : undefined}
              className={cn(
                "w-full py-6 rounded-xl shadow-sm cursor-pointer border-b-4 transition-all duration-300",
                showLabel
                  ? "justify-start px-8 gap-3"
                  : "flex justify-center items-center gap-0 px-0",
                active
                  ? "border-b-primary-foreground/25 bg-primary text-primary-foreground shadow-md hover:bg-primary/90"
                  : "border-2 border-border border-b-4 text-muted-foreground shadow-none hover:bg-muted hover:text-foreground",
              )}
            >
              <item.icon
                className={cn(
                  "size-5 shrink-0 transition-all duration-300",
                  !active && "opacity-70",
                )}
              />
              <span
                className={cn(
                  "text-sm font-semibold whitespace-nowrap overflow-hidden transition-all duration-300",
                  showLabel ? "max-w-xs opacity-100" : "max-w-0 opacity-0",
                )}
              >
                {item.label}
              </span>
            </Button>
          </Link>
        );
      })}
    </div>
  );
};

export function Sidebar({ role = "teacher" }: { role?: string }) {
  const pathname = usePathname();
  const basePath = `/${role}`;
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
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    const handleMobileMenuOpen = () => setMobileOpen(true);
    window.addEventListener("open-mobile-sidebar", handleMobileMenuOpen);
    return () => window.removeEventListener("open-mobile-sidebar", handleMobileMenuOpen);
  }, []);

  return (
    <>

      {/* ── Mobile backdrop ── */}
      {mobileOpen && (
        <div
          className="md:hidden fixed inset-0 z-40 bg-foreground/30 backdrop-blur-sm transition-opacity"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* ── Mobile drawer ── */}
      <aside
        className={cn(
          "md:hidden fixed top-0 left-0 z-50 flex h-full w-64 flex-col border-r border-sidebar-border bg-sidebar shadow-xl transition-transform duration-300 ease-in-out",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex items-center justify-between border-b border-sidebar-border px-4 py-4">
          <span className="text-base font-bold text-sidebar-foreground">Menu</span>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1.5 text-sidebar-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="h-4 shrink-0" />
        <NavContent showLabel pathname={pathname} basePath={basePath} role={role} />
      </aside>

      {/* ── Desktop sidebar ── */}
      <aside
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className={cn(
          "relative z-40 hidden h-full shrink-0 flex-col border-r border-sidebar-border bg-sidebar shadow-lg transition-all duration-300 ease-in-out md:flex",
          hovered ? "w-56 lg:w-60" : "w-18",
        )}
      >
        <div className="h-6 shrink-0" />
        <NavContent showLabel={hovered} pathname={pathname} basePath={basePath} role={role} />
      </aside>
    </>
  );
}
