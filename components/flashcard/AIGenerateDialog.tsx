"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { GenerationConfig } from "@/features/flashcard/types/generate";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Zap } from "lucide-react";

type Difficulty = "easy" | "medium" | "hard" | "tricky" | "";

const DIFFICULTY_OPTIONS: { value: Difficulty; label: string; description: string }[] = [
    { value: "easy", label: "Easy", description: "Definitions & basic recall" },
    { value: "medium", label: "Medium", description: "Concepts & comparisons" },
    { value: "hard", label: "Hard", description: "Multi-step reasoning" },
    { value: "tricky", label: "Tricky", description: "Edge cases & misconceptions" },
];

interface AIGenerateDialogProps {
    children?: React.ReactNode;
    buttonClassName?: string;
    buttonText?: string;
    onProceed?: (config: GenerationConfig) => void;
    topicId: number;
}

export function AIGenerateDialog({
    children,
    buttonClassName = "w-full text-white font-semibold flex-shrink-0",
    buttonText = "Generate with AI",
    onProceed,
    topicId
}: AIGenerateDialogProps) {
    const router = useRouter();

    const [isDialogOpen, setIsDialogOpen] = useState(false);
    // const [title, setTitle] = useState("");
    const [topic, setTopic] = useState("");
    const [difficulty, setDifficulty] = useState<Difficulty>("");
    const [instructions, setInstructions] = useState("");

    const handleProceedAI = () => {
        const config: GenerationConfig = {
            topicId: String(topicId),
            title: "",
            topic: topic.trim(),
            difficulty: difficulty,
            instructions: instructions.trim()
        };

        setIsDialogOpen(false);

        if (onProceed) {
            onProceed(config);
        } else {
            const params = new URLSearchParams();
            if (config.topic) params.set("topic", config.topic);
            if (config.difficulty) params.set("difficulty", config.difficulty);
            if (config.instructions) params.set("instructions", config.instructions);
            params.set("topicId", config.topicId);

            const query = params.toString();
            router.push(`/flashcard/ai-generated${query ? `?${query}` : ""}`);
        }
    };

    return (
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
                {children || (
                    <Button
                        className={`${buttonClassName} py-2 h-10 text-sm rounded-lg transition-all`}
                    >
                        {buttonText}
                    </Button>
                )}
            </DialogTrigger>
            <DialogContent className="sm:max-w-125 h-[90vh] sm:h-auto overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Generate Flashcards with AI</DialogTitle>
                    <DialogDescription className="text-sm text-muted-foreground">
                        Provide a topic, difficulty, and optional instructions to generate new flashcards.
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-6 py-4">

                    {/* Topic */}
                    <div className="space-y-2">
                        <Label htmlFor="flashcard-topic">Topic</Label>
                        <Input
                            id="flashcard-topic"
                            placeholder="e.g. Process scheduling, TCP/IP..."
                            value={topic}
                            onChange={(e) => setTopic(e.target.value)}
                        />
                        <p className="text-xs text-muted-foreground">Optional — what to focus on.</p>
                    </div>

                    {/* Difficulty */}
                    <div className="space-y-3">
                        <Label>Difficulty Level</Label>
                        <div className="grid grid-cols-2 gap-2">
                            {DIFFICULTY_OPTIONS.map((opt) => {
                                const selected = difficulty === opt.value;
                                return (
                                    <button
                                        key={opt.value}
                                        type="button"
                                        onClick={() => setDifficulty(selected ? "" : opt.value)}
                                        className={`
                      flex flex-col items-center justify-center gap-1 rounded-lg border px-3 py-3 text-sm font-medium transition-all
                      ${selected
                                                ? "border-primary bg-primary/10 text-primary"
                                                : "border-border bg-background text-muted-foreground hover:border-primary/50 hover:text-foreground"
                                            }
                    `}
                                    >
                                        <span className="font-semibold">{opt.label}</span>
                                        <span className="text-[10px] sm:text-xs font-normal leading-tight text-center opacity-70">
                                            {opt.description}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* AI Instructions */}
                    <div className="space-y-2">
                        <Label htmlFor="ai-instructions">Instructions to AI</Label>
                        <Textarea
                            id="ai-instructions"
                            placeholder="e.g. Focus on exam-style questions..."
                            value={instructions}
                            onChange={(e) => setInstructions(e.target.value)}
                            className="min-h-20"
                        />
                        <p className="text-xs text-muted-foreground">Optional — extra guidance.</p>
                    </div>

                    <Button
                        onClick={handleProceedAI}
                        className="w-full py-5 text-sm sm:text-base font-semibold text-white rounded-lg mt-4"
                        style={{ backgroundColor: "rgb(124, 58, 237)" }}
                    >
                        Proceed — Generate Flashcards
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
