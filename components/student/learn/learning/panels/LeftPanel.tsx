"use client";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBookOpen, faSearch } from "@fortawesome/free-solid-svg-icons";
import { Input } from "@/components/ui/core-input";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";
import { filterTopicsBySearch } from "@/lib/students/topic-utils";
import { AddTopicCard } from "@/components/book/TopicCard";
import { TopicProgressBadge, type Topic } from "./TopicProgressBadge";
import { resolveIcon } from "@/features/chapter-topic-icons/constants/iconRegistry";

export type TopicProgress = "not_started" | "in_progress" | "completed";

export type Chapter = {
  id: number;
  title: string;
  icon_key?: string | null;
  topics: Topic[];
};

type Props = {
  chapters: Chapter[];
  activeTopicId?: number;
  /** Optional controlled search; when omitted, uses internal state */
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
  /** Replaces the default “Chapters” header row */
  header?: React.ReactNode;
  /** Right side of the default header row (e.g. close in mobile drawer). Ignored when `header` is set. */
  headerEnd?: React.ReactNode;
  searchPlaceholder?: string;
  className?: string;
  /** When set, topic clicks call this instead of navigating to the student learning route */
  onTopicClick?: (topicId: number) => void;
  /** Controlled expansion (single open chapter, same as internal behavior) */
  expandedChapterId?: number | null;
  onExpandedChapterIdChange?: (id: number | null) => void;
  onAddTopic?: (chapterId: number) => void;
  /** Shown in the scroll area when `chapters` is empty */
  emptyChaptersContent?: React.ReactNode;
};

export function LeftPanel({
  chapters,
  activeTopicId,
  searchQuery: controlledSearch,
  onSearchChange,
  header,
  headerEnd,
  searchPlaceholder = "Search topics",
  className,
  onTopicClick,
  expandedChapterId: controlledExpandedChapterId,
  onExpandedChapterIdChange,
  onAddTopic,
  emptyChaptersContent,
}: Props) {
  const [internalSearch, setInternalSearch] = useState("");
  const searchQuery = controlledSearch ?? internalSearch;
  const handleSearchChange = onSearchChange ?? setInternalSearch;

  const isExpansionControlled = onExpandedChapterIdChange !== undefined;
  const [internalExpandedChapterId, setInternalExpandedChapterId] = useState<number | null>(
    () =>
      chapters.find((c) => c.topics.some((t) => t.id === activeTopicId))?.id ??
      chapters[0]?.id ??
      null,
  );
  const expandedChapterId = isExpansionControlled
    ? (controlledExpandedChapterId ?? null)
    : internalExpandedChapterId;
  const setExpandedChapterId = (id: number | null) => {
    if (isExpansionControlled) {
      onExpandedChapterIdChange?.(id);
    } else {
      setInternalExpandedChapterId(id);
    }
  };

  const router = useRouter();
  const searchParams = useSearchParams();

  const handleTopicNavigate = (topicId: number) => {
    if (onTopicClick) {
      onTopicClick(topicId);
      return;
    }
    const params = new URLSearchParams(searchParams?.toString() ?? "");
    router.push(`/student/learn/learning/${topicId}?${params.toString()}`);
  };

  return (
    <div
      className={cn(
        "w-[220px] lg:w-[260px] xl:w-[300px] shrink-0 flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm",
        className,
      )}
    >
      {header ?? (
        <div className="bg-muted px-4 py-3 flex items-center justify-between gap-3 border-b border-border">
          <div className="flex min-w-0 items-center gap-3">
            <FontAwesomeIcon icon={faBookOpen} className="h-5 w-5 shrink-0 text-muted-foreground" />
            <span className="text-muted-foreground font-bold text-sm">Chapters</span>
          </div>
          {headerEnd ? <div className="flex shrink-0 items-center">{headerEnd}</div> : null}
        </div>
      )}

      <div className="bg-muted px-4 pt-3 pb-2">
        <div className="relative">
          <FontAwesomeIcon
            icon={faSearch}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4"
          />
          <Input
            type="text"
            placeholder={searchPlaceholder}
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="w-full pl-10 pr-4 h-10 bg-card border border-input rounded-lg text-xs shadow-sm placeholder:text-muted-foreground focus-visible:ring-ring focus-visible:border-ring font-medium"
          />
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto scroll-pb-8 px-4 pt-4 pb-[max(2.5rem,calc(env(safe-area-inset-bottom)+1.5rem))]">
        {chapters.length === 0
          ? (emptyChaptersContent ?? null)
          : chapters.map((chapter) => {
              const isExpanded = expandedChapterId === chapter.id;
              const filteredTopics = filterTopicsBySearch(chapter.topics, searchQuery);
              const showTopicGrid =
                isExpanded && (chapter.topics.length > 0 || onAddTopic !== undefined);

              return (
                <div key={chapter.id} className="flex flex-col gap-2">
                  <div
                    onClick={() => setExpandedChapterId(isExpanded ? null : chapter.id)}
                    className={cn(
                      "flex items-center justify-between px-4 py-3.5 rounded-xl cursor-pointer transition-colors shadow-sm",
                      isExpanded
                        ? "bg-primary/10 border border-primary text-primary hover:bg-primary/20"
                        : "bg-card border border-border text-muted-foreground hover:bg-muted",
                    )}
                  >
                    <div className="flex items-center gap-3 pr-2">
                      {(() => {
                        const Icon = resolveIcon(chapter.icon_key || "book-open-text");
                        return (
                          <Icon
                            className={cn(
                              "w-4 h-4 shrink-0 mt-0.5",
                              isExpanded ? "" : "text-muted-foreground",
                            )}
                          />
                        );
                      })()}
                      <span className="font-bold text-sm leading-snug">{chapter.title}</span>
                    </div>
                  </div>

                  {showTopicGrid && (
                    <div className="grid grid-cols-2 gap-3 mt-1 mb-2">
                      {filteredTopics.map((topic) => {
                        const isActive = topic.id === activeTopicId;

                        return (
                          <div
                            key={topic.id}
                            onClick={() => handleTopicNavigate(topic.id)}
                            className={cn(
                              "flex flex-col gap-3 p-4 rounded-[14px] border cursor-pointer transition-colors min-h-[140px]",
                              isActive
                                ? "border-primary bg-primary/10 hover:bg-primary/20"
                                : "border-border bg-card hover:border-grey-300",
                            )}
                          >
                            <div
                              className={cn(
                                "w-8 h-8 rounded-lg flex items-center justify-center",
                                isActive
                                  ? "bg-primary/20 text-primary"
                                  : "bg-muted text-muted-foreground",
                              )}
                            >
                              {(() => {
                                const Icon = resolveIcon(topic.icon_key || "table-of-contents");
                                return <Icon className="w-4 h-4" />;
                              })()}
                            </div>
                            <div
                              className={cn(
                                "font-bold text-[13px] leading-snug",
                                isActive ? "text-primary" : "text-muted-foreground",
                              )}
                            >
                              {topic.title}
                            </div>
                            <div className="mt-auto">
                              <TopicProgressBadge topic={topic} />
                            </div>
                          </div>
                        );
                      })}
                      {onAddTopic ? <AddTopicCard onClick={() => onAddTopic(chapter.id)} /> : null}
                    </div>
                  )}
                </div>
              );
            })}
      </div>
    </div>
  );
}
