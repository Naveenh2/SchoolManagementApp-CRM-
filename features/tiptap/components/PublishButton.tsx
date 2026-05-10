"use client";

import { useState } from "react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Upload, CheckCircle2, AlertCircle } from "lucide-react";

interface PublishButtonProps {
  onPublish: () => Promise<void>;
  disabled?: boolean;
  isPublishing?: boolean;
  hasSpellErrors?: boolean;
  hasWordLimitError?: boolean;
  wordCount?: number;
}

export function PublishButton({
  onPublish,
  disabled,
  isPublishing,
  hasSpellErrors,
  hasWordLimitError,
  wordCount,
}: PublishButtonProps) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<"idle" | "success" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [dialogBlockMessage, setDialogBlockMessage] = useState<string | null>(null);

  const blockedBySpell = Boolean(hasSpellErrors);
  const blockedByLimit = Boolean(hasWordLimitError);
  const validationBlocked = blockedBySpell || blockedByLimit;

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (next) setDialogBlockMessage(null);
  }

  async function handleConfirm() {
    setStatus("idle");
    setErrorMsg("");
    if (validationBlocked) {
      const parts: string[] = [];
      if (blockedBySpell) parts.push("spelling issues");
      if (blockedByLimit) {
        parts.push(`the word limit (700 max; you have ${wordCount ?? "?"} words)`);
      }
      setDialogBlockMessage(`Fix ${parts.join(" and ")} before publishing.`);
      return;
    }
    setDialogBlockMessage(null);
    try {
      await onPublish();
      setStatus("success");
      setOpen(false);
      setTimeout(() => setStatus("idle"), 3000);
    } catch (error) {
      setStatus("error");
      setErrorMsg(error instanceof Error ? error.message : "Publish failed");
    }
  }

  return (
    <div className="flex items-center gap-2">
      {status === "success" && (
        <span className="flex items-center gap-1 text-sm text-green-600 animate-in fade-in">
          <CheckCircle2 className="h-4 w-4" />
          Published!
        </span>
      )}
      {status === "error" && (
        <span
          className="flex items-center gap-1 text-sm text-red-600 max-w-[200px] truncate"
          title={errorMsg}
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          {errorMsg}
        </span>
      )}

      <AlertDialog open={open} onOpenChange={handleOpenChange}>
        <AlertDialogTrigger asChild>
          <Button
            className="gap-2"
            disabled={disabled || isPublishing}
            title={
              disabled
                ? "Edit the content to enable publishing"
                : "Publish changes to create a new version"
            }
          >
            <Upload className="h-4 w-4" />
            {isPublishing ? "Publishing…" : "Publish"}
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Publish this page?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-3 text-muted-foreground text-sm">
                <p>
                  This will save the current content as a new published version. The
                  previous version will be stored in version history (up to 3
                  versions).
                </p>
                {validationBlocked && (
                  <p className="text-amber-900 font-medium">
                    {blockedBySpell && "Spelling issues were detected. "}
                    {blockedByLimit &&
                      `Content exceeds the word limit (${wordCount ?? "?"}/700 words). `}
                    Fix these before publishing.
                  </p>
                )}
                {dialogBlockMessage && (
                  <p className="text-destructive font-medium">{dialogBlockMessage}</p>
                )}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPublishing}>Cancel</AlertDialogCancel>
            <Button type="button" onClick={() => void handleConfirm()} disabled={isPublishing}>
              {isPublishing ? "Publishing…" : "Yes, publish"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
