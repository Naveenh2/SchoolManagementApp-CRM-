"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faComments,
  faClone,
  faMessage,
  faFileAlt,
  faHighlighter,
} from "@fortawesome/free-solid-svg-icons";

import { Button } from "@/components/ui/core-button";
import { ChatPanel } from "./chat-panel";
import { FlashcardsPanel } from "./FlashcardsPanel";
import { DiscussionPanel } from "./DiscussionPanel";
import { NotesPanel } from "./NotesPanel";
import { HighlightPanel } from "./HighlightPanel";
import { LearningToolsPanelLayoutProvider } from "./learning-tools-panel-layout-context";
import { cn } from "@/lib/utils";

export type RightPanelTab = "chat" | "flashcards" | "discussion" | "notes" | "edit";

type Props = {
  activeTab: RightPanelTab;
  topicId: number;
  topicTitle: string;
  /** e.g. "123-456" for pageId-pos; scroll to that comment in DiscussionPanel */
  scrollTo?: string;
  /**
   * When true, the icon tab row is not rendered at all.
   * When false, the tab row still only appears from `md` and up (`hidden md:flex`); on small
   * screens use the mobile FAB + list + drawer instead.
   */
  hideTabBar?: boolean;
};

export const RIGHT_PANEL_TOOL_ITEMS: {
  id: RightPanelTab;
  label: string;
  icon: typeof faComments;
}[] = [
  { id: "chat", label: "Chat", icon: faComments  },
  { id: "flashcards", label: "Flashcards", icon: faClone },
  { id: "discussion", label: "Comments", icon: faMessage },
  { id: "notes", label: "Notes", icon: faFileAlt },
  { id: "edit", label: "Highlights", icon: faHighlighter },
];

export function RightContentPanel({
  activeTab,
  topicId,
  topicTitle,
  scrollTo,
  hideTabBar = false,
}: Props) {
  const [currentTab, setCurrentTab] = useState<RightPanelTab>(activeTab);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    setCurrentTab(activeTab);
  }, [activeTab]);

  const handleTabClick = (id: RightPanelTab) => {
    if (!pathname) return;
    const url = new URL(pathname, window.location.origin);
    url.searchParams.set("tab", id);
    router.replace(url.pathname + url.search);
  };

  return (
    <LearningToolsPanelLayoutProvider isMobileToolsDrawer={hideTabBar}>
      <div
        className={cn(
          "flex flex-col gap-3",
          hideTabBar &&
            "h-full min-h-0 flex-1 gap-0 pb-[max(1.25rem,calc(env(safe-area-inset-bottom)+1rem))]",
        )}
      >
      {!hideTabBar ? (
        <div className="hidden md:flex items-center gap-2">
          <div className="flex min-w-0 flex-1 gap-2">
            {RIGHT_PANEL_TOOL_ITEMS.map(({ id, icon }) => {
              const isActive = currentTab === id;
              return (
                <Button
                  key={id}
                  onClick={() => handleTabClick(id)}
                  size="icon"
                  className={cn("flex-1 rounded-xl p-2 cursor-pointer border-2 border-b-4  text-white active:border-b-2 active:translate-y-0.5 transition-all duration-150 ease-in-out", {
                    "bg-primary hover:bg-primary/90 text-primary-foreground border-[#6a2ecc] border-0 border-b-4": isActive,
                    "bg-card border-border text-muted-foreground hover:text-primary-foreground":!isActive,
                  })}
                >
                  <FontAwesomeIcon icon={icon} className="w-5 h-5" />
                </Button>
              );
            })}
          </div>
        </div>
      ) : null}

      <div
        className={cn(
          "bg-card border border-border shadow-sm flex flex-col overflow-hidden",
          hideTabBar
            ? "min-h-0 flex-1 h-full rounded-none border-0 scroll-pb-6"
            : "h-[550px] rounded-2xl",
        )}
      >
        {currentTab === "chat" && <ChatPanel topicId={topicId} topicTitle={topicTitle} />}
        {currentTab === "flashcards" && <FlashcardsPanel topicId={topicId} />}
        {currentTab === "discussion" && <DiscussionPanel topicId={topicId} scrollTo={scrollTo} />}
        {currentTab === "notes" && <NotesPanel topicId={topicId} />}
        {currentTab === "edit" && <HighlightPanel topicId={topicId} />}
      </div>
      </div>
    </LearningToolsPanelLayoutProvider>
  );
}
