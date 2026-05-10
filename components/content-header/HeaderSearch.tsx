"use client";

import { useState } from "react";
import { Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import type { ContentHeaderSearchProps } from "@/types/content-header.types";

const DEFAULT_PLACEHOLDER = "Search for keywords, topic, chapter, anything.";

type HeaderSearchProps = ContentHeaderSearchProps & {
  placeholder?: string;
};

function WebSearchBar({
  onSearch,
  placeholder,
}: {
  onSearch?: (query: string) => void;
  placeholder: string;
}): React.ReactElement {
  const [query, setQuery] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch?.(query);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex-1 max-w-xl mx-auto hidden md:flex border-grey-900"
    >
      <div className="relative w-full">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2" />
        <Input
          type="search"
          placeholder={placeholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="pl-9 bg-muted/60 border-grey-900 rounded-full h-9"
          aria-label="Search"
        />
      </div>
    </form>
  );
}

function MobileSearchSheet({
  onSearch,
  placeholder,
}: {
  onSearch?: (query: string) => void;
  placeholder: string;
}): React.ReactElement {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch?.(query);
    setOpen(false);
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="md:hidden" aria-label="Open search">
          <Search className="size-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="top" className="rounded-t-2xl" showCloseButton={true}>
        <SheetHeader>
          <SheetTitle className="sr-only">Search</SheetTitle>
        </SheetHeader>
        <form onSubmit={handleSubmit} className="mt-4 px-2">
          <div className="relative">
            <Search className="text-muted-foreground pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2" />
            <Input
              type="search"
              placeholder={placeholder}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-9 bg-muted/60 rounded-full h-10"
              autoFocus
              aria-label="Search"
            />
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}

export function HeaderSearch({
  onSearch,
  placeholder = DEFAULT_PLACEHOLDER,
}: HeaderSearchProps): React.ReactElement {
  return (
    <>
      <WebSearchBar onSearch={onSearch} placeholder={placeholder} />
      <MobileSearchSheet onSearch={onSearch} placeholder={placeholder} />
    </>
  );
}
