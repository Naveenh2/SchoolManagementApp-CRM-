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
import { createTopic } from "@/features/contentMetadata/actions/metadata.actions";
import { IconPicker } from "../../../features/chapter-topic-icons/components/IconPicker";
import { getIconsForSubject, suggestIconKey } from "@/features/chapter-topic-icons/constants/iconRegistry";
import type { SubjectType } from "@/features/chapter-topic-icons/constants/iconRegistry";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  chapterId: number | null;
  onTopicAdded?: (topicId: number) => void;
  bookType?: SubjectType;
};

export function AddTopicDialog({
  open,
  onOpenChange,
  chapterId,
  onTopicAdded,
  bookType = "default",
}: Props) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [topicIcon, setTopicIcon] = useState<string | undefined>(undefined);
  const [isIconTouched, setIsIconTouched] = useState(false);
  const icons = getIconsForSubject(bookType, "topic");

  const mutation = useMutation({
    mutationFn: async ({
      chapterId: chId,
      name,
      iconKey,
    }: {
      chapterId: number;
      name: string;
      iconKey?: string;
    }) => {
      const result = await createTopic(chId, name, undefined, iconKey);
      if (!result.success) throw new Error(result.error);
      return result;
    },
    onSuccess: (data) => {
      setTitle("");
      setTopicIcon(undefined);
      onOpenChange(false);
      startTransition(() => {
        router.refresh();
      });
      if (data.topicId && onTopicAdded) {
        onTopicAdded(data.topicId);
      }
    },
  });

  const handleSubmit = () => {
    const trimmed = title.trim();
    if (!chapterId || !trimmed) return;
    mutation.mutate({ chapterId, name: trimmed, iconKey: topicIcon });
  };

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newTitle = e.target.value;
    setTitle(newTitle);
    if (!isIconTouched) {
      setTopicIcon(suggestIconKey(newTitle, bookType, "topic"));
    }
  };

  const handleIconChange = (key: string) => {
    setIsIconTouched(true);
    setTopicIcon((prev) => (prev === key ? undefined : key));
  };

  const handleOpenChange = (next: boolean) => {
    if (!next) {
      setTitle("");
      setTopicIcon(undefined);
      setIsIconTouched(false);
      mutation.reset();
    }
    onOpenChange(next);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add topic</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 py-2">
          <Label htmlFor="topic-title">Name</Label>
          <Input
            id="topic-title"
            value={title}
            onChange={handleTitleChange}
            placeholder="e.g. Introduction"
          />
          <Label>Select Icon (Optional)</Label>
          <IconPicker value={topicIcon} onChange={handleIconChange} icons={icons} />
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
            disabled={mutation.isPending || !title.trim() || !chapterId}
          >
            {mutation.isPending ? "Adding…" : "Add"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
