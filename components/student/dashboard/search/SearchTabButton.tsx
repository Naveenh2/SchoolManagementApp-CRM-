"use client";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { SearchTab } from "@/types/search-modal.types";

type SearchTabButtonProps = {
  tab: SearchTab;
  isActive: boolean;
  resultCount: number;
  onClick: () => void;
};

export function SearchTabButton({
  tab,
  isActive,
  resultCount,
  onClick,
}: SearchTabButtonProps): React.ReactElement {
  return (
    <Button
      onClick={onClick}
      className={cn(
        "flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm transition-all",
        isActive
          ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20"
          : "bg-muted text-muted-foreground ",
      )}
    >
      {tab.icon}
      <span>{tab.label}</span>
      {isActive && resultCount > 0 && (
        <span className="text-xs px-1.5 py-0.5 rounded-md bg-primary-foreground/20">
          {resultCount}
        </span>
      )}
    </Button>
  );
}
