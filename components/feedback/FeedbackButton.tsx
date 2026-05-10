"use client";

import { useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faComment } from "@fortawesome/free-solid-svg-icons";
import FeedbackDialog from "./FeedbackDialog";

interface FeedbackButtonProps {
  topicId: number;
}

export function FeedbackButton({ topicId }: FeedbackButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 h-10 px-4 rounded-xl border border-border bg-card text-muted-foreground hover:text-foreground hover:bg-muted text-sm font-bold transition-all shadow-sm"
        title="Give feedback on this topic"
      >
        <FontAwesomeIcon icon={faComment} className="size-3.5" />
        Feedback
      </button>

      {open && (
        <FeedbackDialog topicId={topicId} onClose={() => setOpen(false)} />
      )}
    </>
  );
}
