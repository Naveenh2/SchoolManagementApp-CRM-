export type Difficulty = "easy" | "medium" | "hard" | "tricky";

export interface FlashcardRequest {
    existingCards?: Array<{
        question: string;
        answer: string;
    }>;
    title?: string;
    topic?: string;
    difficulty?: string;
    userInstructions?: string;
}

export interface FlashcardAISchema {
    question: {
        text: string;
        type: string;
    };
    answer: {
        correct: string;
        explanation: string;
    };
}

export interface OpenAIResponseResult {
    output_text?: string;
    output?: Array<{
        content?: Array<{
            text?: string;
        }>;
        text?: string;
    }>;
    text?: string;
}

export interface ModelParams {
    temperature: number;
    top_p: number;
    max_output_tokens: number;
}
