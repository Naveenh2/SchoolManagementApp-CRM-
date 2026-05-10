"use client";

import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faThumbsUp, faThumbsDown } from "@fortawesome/free-solid-svg-icons";

interface FeedbackDialogProps {
  topicId: number;
  onClose: () => void;
}

type ReactionType = "LIKE" | "DISLIKE";

export default function FeedbackDialog({
  topicId,
  onClose,
}: FeedbackDialogProps) {
  const [reaction, setReaction] = useState<ReactionType | "">("");
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(false);

  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [onClose]);

  const handleOutsideClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (modalRef.current && !modalRef.current.contains(e.target as Node)) {
      onClose();
    }
  };

  const submitFeedback = async () => {
    if (!reaction) {
      toast.error("Please select Like or Dislike");
      return;
    }

    if (!comment.trim()) {
      toast.error("Comment is required");
      return;
    }

    try {
      setLoading(true);

      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topicId, reaction, comment }),
      });

      if (!res.ok) throw new Error("Failed");

      toast.success("Feedback submitted! Thank you 🎉");
      onClose();
    } catch (error) {
      console.error(error);
      toast.error("Submission failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4"
      onClick={handleOutsideClick}
    >
      <motion.div
        ref={modalRef}
        initial={{ opacity: 0, scale: 0.92, y: 24 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.22, ease: "easeOut" }}
        className="bg-card border border-border w-full max-w-md rounded-2xl shadow-2xl p-6 flex flex-col gap-5"
      >
        {/* Header */}
        <div className="text-center">
          <h2 className="text-lg font-black text-foreground">
            How was this topic?
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Your feedback helps us improve the content
          </p>
        </div>

        {/* Reaction buttons */}
        <div className="flex justify-center gap-4">
          <button
            type="button"
            onClick={() => setReaction("LIKE")}
            className={`flex flex-col items-center gap-2 px-6 py-4 rounded-2xl border-2 transition-all hover:scale-105 active:scale-95 ${
              reaction === "LIKE"
                ? "bg-success/10 border-success text-success shadow-md"
                : "border-border text-muted-foreground hover:border-success hover:text-success"
            }`}
          >
            <FontAwesomeIcon icon={faThumbsUp} className="w-6 h-6" />
            <span className="text-sm font-bold">Helpful</span>
          </button>

          <button
            type="button"
            onClick={() => setReaction("DISLIKE")}
            className={`flex flex-col items-center gap-2 px-6 py-4 rounded-2xl border-2 transition-all hover:scale-105 active:scale-95 ${
              reaction === "DISLIKE"
                ? "bg-destructive/10 border-destructive text-destructive shadow-md"
                : "border-border text-muted-foreground hover:border-destructive hover:text-destructive"
            }`}
          >
            <FontAwesomeIcon icon={faThumbsDown} className="w-6 h-6" />
            <span className="text-sm font-bold">Needs Work</span>
          </button>
        </div>

        {/* Comment */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-black text-muted-foreground uppercase tracking-widest">
            Tell us more
          </label>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="What did you like or what could be improved?"
            rows={4}
            maxLength={300}
            className="w-full border border-border bg-background rounded-xl p-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all"
          />
          <div className="text-right text-xs text-muted-foreground">
            {comment.length}/300
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 h-11 rounded-xl border border-border text-muted-foreground font-bold text-sm hover:bg-muted transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={submitFeedback}
            disabled={loading}
            className="flex-1 h-11 rounded-xl bg-primary text-primary-foreground font-bold text-sm hover:bg-primary/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
          >
            {loading ? "Submitting…" : "Submit Feedback"}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
