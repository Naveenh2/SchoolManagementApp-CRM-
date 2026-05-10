"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";

import StudentSideNav from "./StudentSideNav";
import { SidebarProvider } from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";

export default function StudentSideNavWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isLearningPage = pathname?.startsWith("/student/learn/learning");

  const [sidebarOpen, setSidebarOpen] = useState(false);

  // On learning pages: mount StudentSideNav in mobileOnly mode so the
  // mobile drawer + open-mobile-sidebar event listener remain active,
  // but no desktop sidebar column is injected into the layout.
  if (isLearningPage) {
    return (
      <>
        <StudentSideNav mobileOnly />
        {children}
      </>
    );
  }

  return (
    <TooltipProvider>
      <SidebarProvider
        open={sidebarOpen}
        onOpenChange={setSidebarOpen}
        defaultOpen={false}
        className="flex h-full min-h-0 max-h-full w-full min-w-0 flex-1 overflow-hidden"
        style={
          {
            "--sidebar-width": "15rem",
            "--sidebar-width-icon": "5rem",
          } as React.CSSProperties
        }
      >
        <StudentSideNav />
        {/* div (not SidebarInset/main): avoids nested <main>. No overflow-y here — nested scroll with page-level regions (e.g. notes) caused double scrollbars. */}
        <div
          data-slot="sidebar-inset"
          className="relative flex h-full min-h-0 w-full min-w-0 flex-1 flex-col overflow-hidden bg-background"
        >
          {/* Extra flex layer so page roots can shrink below content (min-h-0); avoids whole inset scrolling and hiding fixed headers inside pages. */}
          <div className="flex min-h-0 w-full min-w-0 flex-1 flex-col overflow-hidden">
            {children}
          </div>
        </div>
      </SidebarProvider>
    </TooltipProvider>
  );
}
