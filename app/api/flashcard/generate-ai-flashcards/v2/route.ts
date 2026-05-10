import { NextResponse } from "next/server";
import { logger } from "@/lib/logger";
import { DatabaseContentProvider } from "../services/content-provider";
import { PromptBuilder } from "../services/prompt-builder";
import { AIService } from "../services/ai-service";
import { ResponseParser } from "../services/response-parser";
import { FlashcardRequest } from "../services/types";

export async function POST(request: Request) {
    try {
        const body: FlashcardRequest = await request.json().catch(() => ({}));

        const { topicId } = body as { topicId?: number | string };
        const parsedTopicId = topicId !== undefined && topicId !== null ? Number(topicId) : NaN;

        if (!topicId || Number.isNaN(parsedTopicId)) {
            logger.error(
                { topicId, body },
                "Missing or invalid topicId in generate-ai-flashcards v2 request",
            );

            throw new Error(`Missing or invalid topicId in generate-ai-flashcards v2 request topicId: ${topicId}`)
        }

        const amountToGenerate = 5;

        // 1. Content Extraction
        const contentProvider = new DatabaseContentProvider();
        const contextText = await contentProvider.getContent({ topicId: parsedTopicId });

        // 2. Prompt Building
        const promptBuilder = new PromptBuilder();
        const systemInstructions = promptBuilder.buildSystemInstructions(body, amountToGenerate);
        const inputContent = promptBuilder.buildInputContent(contextText);

        // 3. AI Generation
        const apiKey = process.env.OPENAI_API_KEY;
        if (!apiKey) {
            return NextResponse.json({ error: "OpenAI API key not configured" }, { status: 500 });
        }

        const aiService = new AIService(apiKey);
        const response = await aiService.generateFlashcards(inputContent, systemInstructions, body.difficulty);

        // 4. Response Parsing
        const aiText = ResponseParser.extractText(response);
        const formattedCards = ResponseParser.parseFlashcards(aiText, amountToGenerate);

        return NextResponse.json({ flashcards: formattedCards }, { status: 200 });
    } catch (error) {
        logger.error(error, "Error generating flashcards (v2)");
        return NextResponse.json(
            {
                error: "Failed to generate flashcards",
                details: error instanceof Error ? error.message : "Unknown error",
            },
            { status: 500 },
        );
    }
}
