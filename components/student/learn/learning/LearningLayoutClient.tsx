"use client";

import * as React from "react";
import { startTransition, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
} from "@/components/ui/drawer";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBookOpen,
  faAnglesLeft,
  faAnglesRight,
  faNoteSticky,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import { cn } from "@/lib/utils";
import { ResizableRightPanel } from "@/components/student/learn/learning/panels/ResizableRightPanel";
import {
  RIGHT_PANEL_TOOL_ITEMS,
  type RightPanelTab,
} from "@/components/student/learn/learning/panels/RightContentPanel";
import { FlashcardPrefillProvider } from "@/components/student/learn/learning/panels/flashcard-prefill-context";
import { NotesPrefillProvider } from "@/components/student/learn/learning/panels/notes-prefill-context";

type LearningLayoutClientProps = {
  leftPanel: React.ReactNode;
  centerPanel: React.ReactNode;
  /** Right column: tab strip + panel body. Wrapped in ResizableRightPanel on desktop only. */
  rightContent: React.ReactNode;
  /** Current tools tab from the URL (mobile drawer + desktop). */
  activeToolsTab: RightPanelTab;
};

function cloneLeftPanelForDrawer(
  leftPanel: React.ReactNode,
  headerEnd: React.ReactNode,
): React.ReactNode {
  if (!React.isValidElement(leftPanel)) return leftPanel;
  return React.cloneElement(
    leftPanel as React.ReactElement<{
      className?: string;
      headerEnd?: React.ReactNode;
    }>,
    {
      headerEnd,
      className: cn(
        "h-full min-h-0 w-full max-w-none rounded-none border-0 shadow-none flex-1 flex flex-col",
        (leftPanel.props as { className?: string }).className,
      ),
    },
  );
}

function cloneRightContentForMobileDrawer(rightContent: React.ReactNode): React.ReactNode {
  if (!React.isValidElement(rightContent)) return rightContent;
  return React.cloneElement(
    rightContent as React.ReactElement<{ hideTabBar?: boolean }>,
    { hideTabBar: true },
  );
}

export function LearningLayoutClient({
  leftPanel,
  centerPanel,
  rightContent,
  activeToolsTab,
}: LearningLayoutClientProps) {
  const router = useRouter();
  const pathname = usePathname();

  const [showLeft, setShowLeft] = useState(true);
  const [showRight, setShowRight] = useState(true);

  const [mobileChaptersOpen, setMobileChaptersOpen] = useState(false);
  const [mobileToolsMenuOpen, setMobileToolsMenuOpen] = useState(false);
  const [mobileToolsDrawerOpen, setMobileToolsDrawerOpen] = useState(false);

  useEffect(() => {
    startTransition(() => {
      setMobileChaptersOpen(false);
      setMobileToolsMenuOpen(false);
      setMobileToolsDrawerOpen(false);
    });
  }, [pathname]);

  const handleMobileTabSelect = (tab: RightPanelTab) => {
    if (!pathname) return;
    const url = new URL(pathname, window.location.origin);
    url.searchParams.set("tab", tab);
    router.replace(url.pathname + url.search);
    setMobileToolsMenuOpen(false);
    setMobileToolsDrawerOpen(true);
  };

  const activeToolsLabel =
    RIGHT_PANEL_TOOL_ITEMS.find((t) => t.id === activeToolsTab)?.label ?? "Tools";

  return (
    <NotesPrefillProvider>
    <FlashcardPrefillProvider>
      <div className="flex-1 min-h-0 flex min-w-0 overflow-hidden">
        {/* ── Desktop: Left toggle strip ── */}
        <div className="hidden md:flex shrink-0 w-10 items-start pt-8">
          <Button
            type="button"
            onClick={() => setShowLeft((p) => !p)}
            title={showLeft ? "Hide Chapters" : "Show Chapters"}
            className={cn(
              "flex flex-col items-center gap-2 transition-all duration-200 select-none",
              showLeft
                ? "bg-primary text-primary-foreground border-primary w-10 py-3 rounded-r-2xl border border-l-0 shadow-md"
                : "bg-card text-primary border-border hover:bg-white",
            )}
            aria-label={showLeft ? "Hide Chapters" : "Show Chapters"}
          >
            <FontAwesomeIcon icon={faBookOpen} className="h-4 w-4" />
            <span
              className="text-[9px] font-black uppercase tracking-widest leading-none"
              style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}
            >
              {showLeft ? "Hide" : "Chapters"}
            </span>
            <FontAwesomeIcon
              icon={showLeft ? faAnglesLeft : faAnglesRight}
              className="h-3 w-3 opacity-70"
            />
          </Button>
        </div>

        {showLeft ? (
          <div className="hidden md:block shrink-0 pl-2 py-8 h-full">
            {React.isValidElement(leftPanel)
              ? React.cloneElement(leftPanel as React.ReactElement<{ className?: string }>, {
                  className: cn(
                    "h-full",
                    (leftPanel.props as { className?: string }).className,
                  ),
                })
              : leftPanel}
          </div>
        ) : null}

        <div className="flex-1 min-w-0 overflow-y-auto px-4 py-6 md:px-6 md:py-8 pb-24 md:pb-8">
          {centerPanel}
        </div>

        {showRight ? (
          <div className="hidden md:block shrink-0 pr-2 py-8">
            <ResizableRightPanel>{rightContent}</ResizableRightPanel>
          </div>
        ) : null}

        <div className="hidden md:flex shrink-0 w-10 items-start pt-8">
          <Button
            type="button"
            onClick={() => setShowRight((p) => !p)}
            title={showRight ? "Hide Notes & Tools" : "Show Notes & Tools"}
            className={cn(
              "flex flex-col items-center gap-2 transition-all duration-200 select-none",
              showRight
               ? "bg-primary text-primary-foreground border-primary w-10 py-3 rounded-l-2xl border border-r-0 shadow-md"
                : "bg-card text-primary border-border hover:bg-white",
            )}
            aria-label={showRight ? "Hide Notes & Tools" : "Show Notes & Tools"}
          >
            <FontAwesomeIcon
              icon={showRight ? faAnglesRight : faAnglesLeft}
              className="h-3 w-3 opacity-70"
            />
            <span
              className="text-[9px] font-black uppercase tracking-widest leading-none"
              style={{ writingMode: "vertical-rl" }}
            >
              {showRight ? "Hide" : "Notes"}
            </span>
            <FontAwesomeIcon icon={faNoteSticky} className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* ── Mobile: corner FABs ── */}
      <div className="md:hidden pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-between px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-2">
        <Button
          type="button"
          size="icon"
          className="pointer-events-auto size-12 rounded-full shadow-lg border border-border bg-card text-primary hover:bg-primary hover:text-primary-foreground"
          aria-label="Open chapters"
          onClick={() => {
            setMobileToolsMenuOpen(false);
            setMobileToolsDrawerOpen(false);
            setMobileChaptersOpen(true);
          }}
        >
          <FontAwesomeIcon icon={faBookOpen} className="size-5" />
        </Button>
        <Button
          type="button"
          size="icon"
          className="pointer-events-auto size-12 rounded-full shadow-lg border border-border bg-card text-primary hover:bg-primary hover:text-primary-foreground"
          aria-label="Open learning tools"
          onClick={() => {
            setMobileChaptersOpen(false);
            setMobileToolsDrawerOpen(false);
            setMobileToolsMenuOpen((open) => !open);
          }}
        >
          <FontAwesomeIcon icon={faNoteSticky} className="size-5" />
        </Button>
      </div>

      {/* ── Mobile: tools option list (FAB tap); choosing one opens the drawer below ── */}
      {mobileToolsMenuOpen ? (
        <>
          <button
            type="button"
            className="md:hidden fixed inset-0 z-40 bg-black/40"
            aria-label="Close tools menu"
            onClick={() => setMobileToolsMenuOpen(false)}
          />
          <div
            className="md:hidden fixed z-50 flex flex-col items-end gap-2 right-4 bottom-[calc(5rem+env(safe-area-inset-bottom))]"
            role="menu"
            aria-label="Learning tools"
          >
            {RIGHT_PANEL_TOOL_ITEMS.map(({ id, label, icon }) => {
              const isActive = activeToolsTab === id;
              return (
                <Button
                  key={id}
                  type="button"
                  role="menuitem"
                  variant="secondary"
                  className={cn(
                    "h-11 min-w-42 justify-start gap-3 rounded-xl border border-border bg-card px-4 shadow-md",
                    "text-primary font-semibold",
                    isActive && "ring-2 ring-primary ring-offset-2",
                  )}
                  onClick={() => handleMobileTabSelect(id)}
                >
                  <FontAwesomeIcon icon={icon} className="size-4 shrink-0" />
                  {label}
                </Button>
              );
            })}
            <Button
              type="button"
              size="icon"
              className="size-12 rounded-xl bg-primary text-primary-foreground shadow-md hover:bg-primary/90"
              aria-label="Close tools menu"
              onClick={() => setMobileToolsMenuOpen(false)}
            >
              <FontAwesomeIcon icon={faXmark} className="size-5" />
            </Button>
          </div>
        </>
      ) : null}

      {/* ── Below md: chapters in shadcn Drawer (vaul, direction bottom) ── */}
      <div className="md:hidden">
        <Drawer
          direction="bottom"
          open={mobileChaptersOpen}
          onOpenChange={setMobileChaptersOpen}
        >
          <DrawerContent
            className={cn(
              "gap-0 p-0 flex flex-col bg-background",
              "w-full max-w-none",
              "data-[vaul-drawer-direction=bottom]:min-h-[50dvh] data-[vaul-drawer-direction=bottom]:max-h-[75dvh]",
            )}
          >
            <DrawerTitle className="sr-only pt-2">Chapters</DrawerTitle>
            <DrawerDescription className="sr-only">
              Navigate chapters and topics for this book
            </DrawerDescription>
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden pb-[max(1rem,calc(env(safe-area-inset-bottom)+0.75rem))]">
              {cloneLeftPanelForDrawer(
                leftPanel,
                <DrawerClose asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-8 shrink-0 text-muted-foreground hover:text-foreground"
                    aria-label="Close chapters"
                  >
                    <FontAwesomeIcon icon={faXmark} className="size-4" />
                  </Button>
                </DrawerClose>,
              )}
            </div>
          </DrawerContent>
        </Drawer>
      </div>

      {/* ── Below md: tools in bottom drawer (not right sidebar sheet) ── */}
      <div className="md:hidden">
        <Drawer
          direction="bottom"
          open={mobileToolsDrawerOpen}
          onOpenChange={setMobileToolsDrawerOpen}
        >
          <DrawerContent
            className={cn(
              "gap-0 p-0 flex flex-col bg-background",
              "w-full max-w-none",
              "data-[vaul-drawer-direction=bottom]:min-h-[50dvh] data-[vaul-drawer-direction=bottom]:max-h-[75dvh]",
            )}
          >
            <DrawerTitle className="sr-only">{activeToolsLabel}</DrawerTitle>
            <DrawerDescription className="sr-only">
              {activeToolsLabel} — use the close control in the panel header
            </DrawerDescription>
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden pb-[max(1rem,calc(env(safe-area-inset-bottom)+0.75rem))]">
              {mobileToolsDrawerOpen ? cloneRightContentForMobileDrawer(rightContent) : null}
            </div>
          </DrawerContent>
        </Drawer>
      </div>
    </FlashcardPrefillProvider>
    </NotesPrefillProvider>
  );
}
