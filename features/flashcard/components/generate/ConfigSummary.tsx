"use client";

import { GenerationConfig } from "../../types/generate";

interface ConfigSummaryProps {
    config: GenerationConfig;
}

export function ConfigSummary({ config }: ConfigSummaryProps) {
    const { title, topic, difficulty } = config;
    if (!title && !topic && !difficulty) return null;

    return (
        <div className="flex flex-wrap gap-2 mb-4">
            {title && (
                <span className="inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
                    📚 {title}
                </span>
            )}
            {topic && (
                <span className="inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
                    🏷️ {topic}
                </span>
            )}
            {difficulty && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[rgb(124,58,237)]/10 px-3 py-1 text-xs font-semibold text-[rgb(124,58,237)] capitalize">
                    ⚡ {difficulty}
                </span>
            )}
        </div>
    );
}
