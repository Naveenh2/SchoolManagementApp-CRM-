import OpenAI from "openai";
import { ModelParams } from "./types";

// Read from env with fallbacks
const MODEL_NAME = process.env.AI_MODEL ?? "gpt-4o-mini";
const BASE_TEMPERATURE = parseFloat(process.env.FLASHCARD_AI_TEMPERATURE ?? "0.25");
const BASE_MAX_TOKENS = parseInt(process.env.FLASHCARD_AI_MAX_OUTPUT_TOKENS ?? "2500", 10);

const DEFAULT_MODEL_PARAMS: ModelParams = {
    temperature: BASE_TEMPERATURE,
    top_p: 1.0,
    max_output_tokens: BASE_MAX_TOKENS
};

const DIFFICULTY_MODEL_PARAMS: Record<string, ModelParams> = {
    easy: { temperature: BASE_TEMPERATURE, top_p: 1.0, max_output_tokens: BASE_MAX_TOKENS - 500 },
    medium: { temperature: BASE_TEMPERATURE, top_p: 1.0, max_output_tokens: BASE_MAX_TOKENS },
    hard: { temperature: BASE_TEMPERATURE, top_p: 1.0, max_output_tokens: BASE_MAX_TOKENS + 500 },
    tricky: { temperature: BASE_TEMPERATURE, top_p: 0.95, max_output_tokens: BASE_MAX_TOKENS + 500 },
};

export class AIService {
    private client: OpenAI;

    constructor(apiKey: string) {
        this.client = new OpenAI({ apiKey });
    }

    private isReasoningModel(model: string): boolean {
        return model.startsWith("o1") ||
            model.startsWith("o3") ||
            model.startsWith("gpt-4.5") ||
            model.startsWith("gpt-5");
    }

    async generateFlashcards(input: string, instructions: string, difficulty: string = "") {
        const params = DIFFICULTY_MODEL_PARAMS[difficulty] || DEFAULT_MODEL_PARAMS;
        const isReasoning = this.isReasoningModel(MODEL_NAME);

        const requestPayload: Record<string, unknown> = {
            model: MODEL_NAME,
            input: input,
            instructions: instructions,
            text: {
                format: {
                    type: "json_schema",
                    name: "flashcards_array",
                    schema: {
                        type: "object",
                        properties: {
                            flashcards: {
                                type: "array",
                                items: {
                                    type: "object",
                                    properties: {
                                        question: {
                                            type: "object",
                                            properties: {
                                                text: { type: "string" },
                                                type: { type: "string" },
                                            },
                                            required: ["text", "type"],
                                            additionalProperties: false,
                                        },
                                        answer: {
                                            type: "object",
                                            properties: {
                                                correct: { type: "string" },
                                                explanation: { type: "string" },
                                            },
                                            required: ["correct", "explanation"],
                                            additionalProperties: false,
                                        },
                                    },
                                    required: ["question", "answer"],
                                    additionalProperties: false,
                                },
                            },
                        },
                        required: ["flashcards"],
                        additionalProperties: false,
                    },
                    strict: true,
                },
            },
        };

        if (params.max_output_tokens) {
            requestPayload.max_output_tokens = params.max_output_tokens;
        }

        if (!isReasoning) {
            if (params.temperature !== undefined) requestPayload.temperature = params.temperature;
            if (params.top_p !== undefined) requestPayload.top_p = params.top_p;
        }

        return await this.client.responses.create(requestPayload);
    }
}
