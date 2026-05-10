"use client";

import { AIGenerateDialog } from "@/components/flashcard/AIGenerateDialog";
import { Suspense } from "react";

export function AIGenerateSection({ topicId }: { topicId: number }) {
    return (
        <div className="bg-card rounded-xl border shadow-sm p-4 sm:p-6 mb-8 mt-4">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                <div>
                    <h2 className="text-base sm:text-lg font-semibold text-foreground">Want to save time?</h2>
                    <p className="text-sm text-muted-foreground mt-1">
                        Let our AI instantly generate a full deck of flashcards from the topic materials.
                    </p>
                </div>
                <Suspense fallback={<div className="flex items-center justify-center min-h-screen">Loading ...</div>}>
                    <AIGenerateDialog topicId={topicId} />
                </Suspense>
            </div>
        </div>
    );
}
