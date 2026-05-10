"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { parseJsonSafe } from "@/lib/utils";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faThumbsUp,
  faThumbsDown,
  faPaperPlane,
} from "@fortawesome/free-solid-svg-icons";

interface TopicFeedbackWidgetProps {
  topicId: number;
}

type ReactionType = "LIKE" | "DISLIKE";

export function TopicFeedbackWidget({ topicId }: TopicFeedbackWidgetProps) {
  const [reaction, setReaction] = useState<ReactionType | null>(null);
  const [comment, setComment] = useState("");
  const [hasExistingFeedback, setHasExistingFeedback] = useState(false);
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);

  // On mount, check if the user already submitted feedback for the CURRENT
  // content version. If they did, show the thank-you state immediately.
  useEffect(() => {
    let cancelled = false;
    setReaction(null);
    setComment("");
    setHasExistingFeedback(false);
    setChecking(true);

    const check = async () => {
      try {
        const res = await fetch(`/api/feedback?topicId=${topicId}`);
        if (!res.ok || cancelled) return;
        const data = await parseJsonSafe<{ existing?: { reaction?: ReactionType; comment?: string } }>(res);
        if (data?.existing) {
          // Pre-fill existing feedback so users can edit it.
          setReaction(data.existing.reaction ?? null);
          setComment(data.existing.comment ?? "");
          setHasExistingFeedback(true);
        }
      } catch {
        // Non-critical — just show the fresh form on error
      } finally {
        if (!cancelled) setChecking(false);
      }
    };

    check();
    return () => { cancelled = true; };
  }, [topicId]);

  const handleSubmit = async () => {
    if (!reaction) {
      toast.error("Pick 👍 or 👎 first!");
      return;
    }
    if (!comment.trim()) {
      toast.error("Please leave a comment before submitting.");
      return;
    }

    try {
      setLoading(true);
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topicId,
          reaction,
          comment: comment.trim(),
        }),
      });

      if (!res.ok) throw new Error("Failed");

      setHasExistingFeedback(true);
      toast.success(hasExistingFeedback ? "Feedback updated." : "Thanks for your feedback! 🎉");
    } catch {
      toast.error("Couldn't save feedback. Try again.");
    } finally {
      setLoading(false);
    }
  };

  // Don't flash the form while we're checking for an existing submission
  if (checking) return null;

  return (
    <div className="mt-6 rounded-2xl border border-border bg-card shadow-sm p-5 flex flex-col gap-4">
      <p className="text-sm font-black text-foreground text-center">
        Was this topic helpful?
      </p>
      {hasExistingFeedback && (
        <p className="text-xs text-muted-foreground text-center">
          You have already submitted feedback for this version. You can edit it anytime.
        </p>
      )}

      {/* Reaction buttons */}
      <div className="flex justify-center gap-4">
        <button
          type="button"
          onClick={() => setReaction((p) => (p === "LIKE" ? null : "LIKE"))}
          className={`flex flex-col items-center gap-1.5 px-8 py-3 rounded-2xl border-2 font-black text-sm transition-all active:scale-95 ${
            reaction === "LIKE"
              ? "bg-success/10 border-success text-success scale-105 shadow-md"
              : "border-border text-muted-foreground hover:border-success hover:text-success hover:scale-105"
          }`}
        >
          <FontAwesomeIcon icon={faThumbsUp} className="w-6 h-6" />
          <span>Yes!</span>
        </button>

        <button
          type="button"
          onClick={() =>
            setReaction((p) => (p === "DISLIKE" ? null : "DISLIKE"))
          }
          className={`flex flex-col items-center gap-1.5 px-8 py-3 rounded-2xl border-2 font-black text-sm transition-all active:scale-95 ${
            reaction === "DISLIKE"
              ? "bg-destructive/10 border-destructive text-destructive scale-105 shadow-md"
              : "border-border text-muted-foreground hover:border-destructive hover:text-destructive hover:scale-105"
          }`}
        >
          <FontAwesomeIcon icon={faThumbsDown} className="w-6 h-6" />
          <span>Not really</span>
        </button>
      </div>

      {/* Comment — visible only after a reaction is picked */}
      {reaction && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          className="flex flex-col gap-1.5 overflow-hidden"
        >
          <label className="text-xs font-black text-muted-foreground uppercase tracking-widest">
            Leave a comment{" "}
            <span className="text-destructive">*</span>
          </label>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Tell us what you think about this topic…"
            rows={3}
            maxLength={300}
            className="w-full border border-border bg-background rounded-xl p-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all"
          />
          <div className="text-right text-xs text-muted-foreground">
            {comment.length}/300
          </div>
        </motion.div>
      )}

      {/* Submit */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleSubmit}
          disabled={loading || !reaction || !comment.trim()}
          className="flex items-center gap-2 px-5 h-10 rounded-xl bg-primary text-primary-foreground font-black text-sm hover:bg-primary/90 transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-sm active:scale-95"
        >
          <FontAwesomeIcon icon={faPaperPlane} className="w-3.5 h-3.5" />
          {loading ? "Saving…" : hasExistingFeedback ? "Update Feedback" : "Send Feedback"}
        </button>
      </div>
    </div>
  );
}
