"use client";

import { useState, useTransition } from "react";
import {
  AlertDialog,
  AlertDialogAction,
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
import { publishPage } from "../actions";
import type { JSONContent } from "@tiptap/react";

export function PublishButton({
  pageId,
  userId,
  getContent,
  isDirty,
}: {
  pageId: number;
  userId: number;
  getContent: () => { json?: JSONContent; text?: string; html?: string };
  isDirty: boolean;
}) {
  const [isPending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<"idle" | "success" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");

  async function handlePublish() {
    const content = getContent();
    setStatus("idle");
    setErrorMsg("");

    startTransition(async () => {
      try {
        await publishPage(pageId, userId, content);
        setStatus("success");
        setOpen(false);
        setTimeout(() => setStatus("idle"), 3000);
      } catch (error) {
        console.error("Failed to publish:", error);
        setStatus("error");
        setErrorMsg(error instanceof Error ? error.message : "Unknown error");
      }
    });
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
          {errorMsg || "Publish failed"}
        </span>
      )}

      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogTrigger asChild>
          <Button
            className="gap-2"
            disabled={!isDirty || isPending}
            title={
              !isDirty
                ? "Edit the content to enable publishing"
                : "Publish changes to create a new version"
            }
          >
            <Upload className="h-4 w-4" />
            {isPending ? "Publishing…" : "Publish"}
          </Button>
        </AlertDialogTrigger>

        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Publish this page?</AlertDialogTitle>
            <AlertDialogDescription>
              This will save the current content as a new published version. The previous
              version will be stored in version history (up to 3 versions).
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handlePublish} disabled={isPending}>
              {isPending ? "Publishing…" : "Yes, publish"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

