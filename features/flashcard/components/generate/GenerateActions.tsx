import { AIGenerateDialog } from "@/components/flashcard/AIGenerateDialog";
import { Button } from "@/components/ui/button";
import { GenerationConfig } from "@/features/flashcard/types/generate";

interface GenerateActionsProps {
    onCreateManual?: () => void;
    onAIGenerate?: (config: GenerationConfig) => void;
    topicId: number;
}

export function GenerateActions({ onCreateManual, onAIGenerate, topicId }: GenerateActionsProps) {
    return (
        <div className="space-y-2 space-x-1">
            <AIGenerateDialog
                onProceed={onAIGenerate}
                topicId={topicId}
                buttonText="Generate via AI"
                buttonClassName="text-white font-semibold flex-shrink-0"
            />
            <Button
                variant="outline"
                onClick={onCreateManual}
                className="h-10 py-2 font-semibold text-center border text-sm text-muted-foreground hover:text-foreground hover:bg-muted/50 rounded-lg transition-all"
            >
                Generate Yourself
            </Button>
        </div>
    );
}
