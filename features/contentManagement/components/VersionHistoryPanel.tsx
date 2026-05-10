"use client";

import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { History, Clock, User } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import type { VersionEntry } from "../data";

export type { VersionEntry };

export function VersionHistoryPanel({
  history,
  onSelectVersion,
  activeVersionNumber,
}: {
  history: VersionEntry[];
  onSelectVersion?: (entry: VersionEntry) => void;
  activeVersionNumber?: number | null;
}) {
  return (
    <Card className="h-full" id="version-history-panel">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <History className="h-5 w-5 text-muted-foreground" />
          <CardTitle className="text-lg">Version History</CardTitle>
        </div>
        <div>
          {history.length === 0
            ? "No published versions yet"
            : `${history.length} version${history.length > 1 ? "s" : ""} stored (max 3)`}
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {history.length === 0 ? (
          <div className="px-6 pb-6 text-sm text-muted-foreground">
            Publish the page to create the first version snapshot.
          </div>
        ) : (
          <ScrollArea className="max-h-[400px]">
            <div className="space-y-0">
              {history.map((entry, index) => (
                <div key={entry.id}>
                  {index > 0 && <Separator />}
                  <div
                    className={`px-6 py-4 transition-colors border-b last:border-0 cursor-pointer group ${
                      activeVersionNumber === entry.version_number
                        ? "bg-primary/5 ring-1 ring-inset ring-primary/20"
                        : "hover:bg-muted/30"
                    }`}
                    onClick={() => onSelectVersion?.(entry)}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-2">
                          <span
                            className={`font-bold text-sm transition-colors ${
                              activeVersionNumber === entry.version_number
                                ? "text-primary"
                                : "group-hover:text-primary"
                            }`}
                          >
                            Version {entry.version_number}
                          </span>
                          {index === 0 && (
                            <Badge variant="secondary" className="text-[10px] h-4 px-1">
                              Latest
                            </Badge>
                          )}
                          {activeVersionNumber === entry.version_number && (
                            <div className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
                          )}
                        </div>

                        <div className="flex flex-col gap-0.5 text-[10px] text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {new Date(entry.created_at).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                          <span className="flex items-center gap-1">
                            <User className="h-3 w-3" />
                            {entry.created_by_name}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
}

