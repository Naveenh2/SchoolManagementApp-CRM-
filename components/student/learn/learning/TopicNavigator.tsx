"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faAnglesLeft,
  faChevronRight,
} from "@fortawesome/free-solid-svg-icons";

interface TopicNavigatorProps {
  prevTopic: { id: number; title: string } | null;
  nextTopic: { id: number; title: string } | null;
}

export function TopicNavigator({ prevTopic, nextTopic }: TopicNavigatorProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const navigate = (topicId: number) => {
    const params = new URLSearchParams(searchParams?.toString() ?? "");
    router.push(`/student/learn/learning/${topicId}?${params.toString()}`);
  };

  if (!prevTopic && !nextTopic) return null;

  return (
    <div className="mt-6 flex items-center justify-between">
      {/* Previous — outlined ghost pill */}
      {prevTopic ? (
        <button
          type="button"
          onClick={() => navigate(prevTopic.id)}
          className="flex items-center gap-2 h-9 px-4 rounded-full border border-border bg-background text-sm font-semibold text-foreground hover:bg-muted hover:border-border/80 transition-all active:scale-95"
        >
          <FontAwesomeIcon icon={faAnglesLeft} className="w-3.5 h-3.5 text-muted-foreground" />
          Previous
        </button>
      ) : (
        <div />
      )}

      {/* Next — filled primary pill */}
      {nextTopic ? (
        <button
          type="button"
          onClick={() => navigate(nextTopic.id)}
          className="flex items-center gap-2 h-9 px-5 rounded-full bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-all shadow-sm active:scale-95"
        >
          Next
          <FontAwesomeIcon icon={faChevronRight} className="w-3 h-3" />
        </button>
      ) : (
        <div />
      )}
    </div>
  );
}
