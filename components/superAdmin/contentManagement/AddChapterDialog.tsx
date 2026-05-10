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
import { createChapter } from "@/features/contentMetadata/actions/metadata.actions";
import { IconPicker } from "../../../features/chapter-topic-icons/components/IconPicker";
import { getIconsForSubject, suggestIconKey } from "@/features/chapter-topic-icons/constants/iconRegistry";
import type { SubjectType } from "@/features/chapter-topic-icons/constants/iconRegistry";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  bookId: number;
  onChapterAdded?: (chapterId: number) => void;
  bookType?: SubjectType;
};

export function AddChapterDialog({
  open,
  onOpenChange,
  bookId,
  onChapterAdded,
  bookType = "default",
}: Props) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [chapterIcon, setChapterIcon] = useState<string | undefined>(undefined);
  const [isIconTouched, setIsIconTouched] = useState(false);
  const icons = getIconsForSubject(bookType, "chapter");

  const mutation = useMutation({
    mutationFn: async ({ name, iconKey }: { name: string; iconKey?: string }) => {
      const result = await createChapter(bookId, name, undefined, iconKey);
      if (!result.success) throw new Error(result.error);
      return result;
    },
    onSuccess: (data) => {
      setTitle("");
      setChapterIcon(undefined);
      onOpenChange(false);
      startTransition(() => {
        router.refresh();
      });
      if (data.chapterId && onChapterAdded) {
        onChapterAdded(data.chapterId);
      }
    },
  });

  const handleSubmit = () => {
    const trimmed = title.trim();
    if (!trimmed) return;
    mutation.mutate({ name: trimmed, iconKey: chapterIcon });
  };

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newTitle = e.target.value;
    setTitle(newTitle);
    if (!isIconTouched) {
      setChapterIcon(suggestIconKey(newTitle, bookType, "chapter"));
    }
  };

  const handleIconChange = (key: string) => {
    setIsIconTouched(true);
    setChapterIcon((prev) => (prev === key ? undefined : key));
  };

  const handleOpenChange = (next: boolean) => {
    if (!next) {
      setTitle("");
      setChapterIcon(undefined);
      setIsIconTouched(false);
      mutation.reset();
    }
    onOpenChange(next);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add chapter</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 py-2">
          <Label htmlFor="chapter-title">Name</Label>
          <Input
            id="chapter-title"
            value={title}
            onChange={handleTitleChange}
            placeholder="e.g. Introduction"
          />
          <Label>Select Icon (Optional)</Label>
          <IconPicker value={chapterIcon} onChange={handleIconChange} icons={icons} />
          {mutation.isError && (
            <p className="text-sm text-destructive">{mutation.error?.message}</p>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => handleOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={mutation.isPending || !title.trim()}>
            {mutation.isPending ? "Adding…" : "Add"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
