"use client";

import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type IconEntry = { key: string; label: string; icon: React.ComponentType<{ className?: string }> };

type Props = {
  value?: string;
  onChange: (key: string) => void;
  icons: IconEntry[];
};

export function IconPicker({ value, onChange, icons }: Props) {
  return (
    <div className="space-y-2">
      <div className="max-h-64 overflow-y-auto">
        <div className="grid grid-cols-4 gap-2">
          {icons.map((entry) => {
            const Icon = entry.icon;
            const isSelected = value === entry.key;
            return (
              <Button
                key={entry.key}
                variant={isSelected ? "default" : "outline"}
                size="sm"
                onClick={() => {
                const isSelected = value === entry.key;
                onChange(isSelected ? "" : entry.key);
              }}
                className={cn("flex flex-col items-center gap-1 p-2 h-auto")}
              >
                <Icon className="w-5 h-5" />
                <span className="text-xs text-center">{entry.label}</span>
              </Button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
