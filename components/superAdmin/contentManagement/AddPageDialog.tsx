"use client";

import { useState, startTransition } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { createPage } from "@/features/contentMetadata/actions/metadata.actions";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  topicId: number;
  /** Suggested next page number (max + 1) for display */
  suggestedPageNumber?: number;
};

export function AddPageDialog({
  open,
  onOpenChange,
  topicId,
  suggestedPageNumber = 1,
}: Props) {
  const router = useRouter();
  const [pageNumberInput, setPageNumberInput] = useState("");

  const mutation = useMutation({
    mutationFn: async (pageOrder: number | undefined) => {
      const result = await createPage(topicId, pageOrder);
      if (!result.success) throw new Error(result.error);
      return result;
    },
    onSuccess: (result) => {
      setPageNumberInput("");
      onOpenChange(false);
      startTransition(() => {
        router.refresh();
      });
      if (result.pageId) {
        router.push(`/editor?pageId=${result.pageId}`);
      }
    },
  });

  const handleSubmit = () => {
    const trimmed = pageNumberInput.trim();
    const pageOrder: number | undefined =
      trimmed === ""
        ? undefined
        : (() => {
            const n = parseInt(trimmed, 10);
            return Number.isNaN(n) || n < 1 ? undefined : n;
          })();
    if (pageOrder !== undefined && pageOrder < 1) return;
    mutation.mutate(pageOrder);
  };

  const handleOpenChange = (next: boolean) => {
    if (!next) {
      setPageNumberInput("");
      mutation.reset();
    }
    onOpenChange(next);
  };

  const pageOrderValid =
    pageNumberInput.trim() === "" ||
    (() => {
      const n = parseInt(pageNumberInput.trim(), 10);
      return !Number.isNaN(n) && n >= 1;
    })();

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add page</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 py-2">
          <Label htmlFor="page-number">
            Page number{" "}
            <span className="font-normal text-muted-foreground">(optional)</span>
          </Label>
          <Input
            id="page-number"
            type="number"
            min={1}
            placeholder={`e.g. ${suggestedPageNumber} (leave empty for auto)`}
            value={pageNumberInput}
            onChange={(e) => setPageNumberInput(e.target.value)}
          />
          {mutation.isError && (
            <p className="text-sm text-destructive">{mutation.error?.message}</p>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => handleOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={mutation.isPending || !pageOrderValid}
          >
            {mutation.isPending ? "Adding…" : "Add page"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
