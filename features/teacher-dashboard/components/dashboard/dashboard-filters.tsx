"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { ChevronDown } from "lucide-react";

interface FilterOption {
  id: number;
  name: string;
}

interface DashboardFiltersProps {
  classes: FilterOption[];
  subjects: FilterOption[];
  selectedClassId?: number;
  selectedSubjectId?: number;
}

export function DashboardFilters({
  classes,
  subjects,
  selectedClassId,
  selectedSubjectId,
}: DashboardFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const updateFilter = (key: "classId" | "subjectId", value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value === "") {
      params.delete(key);
    } else {
      params.set(key, value);
    }
    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`);
    });
  };

  return (
    <div className={`flex flex-wrap gap-2 transition-opacity ${isPending ? "opacity-60 pointer-events-none" : ""}`}>
      {/* Class filter */}
      <div className="relative">
        <select
          value={selectedClassId ?? ""}
          onChange={(e) => updateFilter("classId", e.target.value)}
          className="h-9 cursor-pointer appearance-none rounded-lg border border-border bg-background py-1 pr-8 pl-3 text-sm font-medium text-foreground shadow-sm transition-all hover:border-primary/60 focus:border-primary focus:ring-2 focus:ring-ring/30 focus:outline-none"
        >
          <option value="">All Classes</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              Class {c.name}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute top-1/2 right-2 size-3.5 -translate-y-1/2 text-muted-foreground" />
      </div>

      {/* Subject filter */}
      <div className="relative">
        <select
          value={selectedSubjectId ?? ""}
          onChange={(e) => updateFilter("subjectId", e.target.value)}
          className="h-9 cursor-pointer appearance-none rounded-lg border border-border bg-background py-1 pr-8 pl-3 text-sm font-medium text-foreground shadow-sm transition-all hover:border-primary/60 focus:border-primary focus:ring-2 focus:ring-ring/30 focus:outline-none"
        >
          <option value="">All Subjects</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute top-1/2 right-2 size-3.5 -translate-y-1/2 text-muted-foreground" />
      </div>

      {/* Clear filters */}
      {(selectedClassId || selectedSubjectId) && (
        <button
          onClick={() => {
            startTransition(() => router.push(pathname));
          }}
          className="h-9 rounded-lg border border-border px-3 text-sm font-medium text-muted-foreground transition-all hover:border-destructive/30 hover:bg-destructive/10 hover:text-destructive"
        >
          Clear
        </button>
      )}
    </div>
  );
}
