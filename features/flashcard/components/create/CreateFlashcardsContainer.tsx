"use client";

import { AIGenerateSection } from "./AIGenerateSection";
import { ManualCreationSection } from "./ManualCreationSection";
import { Suspense } from "react";

interface CreateFlashcardsContainerProps {
    topicId?: number;
    onBack?: () => void;
    onSuccess?: () => void;
}

export function CreateFlashcardsContainer({ topicId, onBack, onSuccess }: CreateFlashcardsContainerProps) {
    return (
        <div className="flex-1 w-full bg-background">
            <div className="max-w-4xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
                {/* AI Section (optional if we already selected manual) */}
                {!onBack && topicId && <AIGenerateSection topicId={topicId} />}

                <Suspense fallback={<div className="flex items-center justify-center p-10">Loading ...</div>}>
                    <ManualCreationSection 
                        overrideTopicId={topicId}
                        onSuccess={onSuccess}
                    />
                </Suspense>
            </div>
        </div>
    );
}
