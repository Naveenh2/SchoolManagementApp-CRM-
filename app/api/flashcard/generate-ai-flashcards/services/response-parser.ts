import { OpenAIResponseResult, FlashcardAISchema } from "./types";

export class ResponseParser {
    static extractText(response: unknown): string {
        if (typeof response === "string") {
            return response;
        }

        const result = response as OpenAIResponseResult;
        if (result.output_text) {
            return result.output_text;
        }

        if (Array.isArray(result.output)) {
            const firstOutput = result.output[0];
            if (firstOutput && Array.isArray(firstOutput.content)) {
                return firstOutput.content[0]?.text || "";
            }
            if (firstOutput && firstOutput.text) {
                return firstOutput.text;
            }
            if (typeof firstOutput === "string") {
                return firstOutput;
            }
            return JSON.stringify(result.output);
        }

        if (result.text) {
            return result.text;
        }

        return JSON.stringify(response);
    }

    static parseFlashcards(aiResponse: string, amount: number) {
        let newCards = [];
        try {
            const parsed = JSON.parse(aiResponse);
            newCards = parsed.flashcards || [];
        } catch {
            const jsonMatch =
                aiResponse.match(/```json\n([\s\S]*?)\n```/) ||
                aiResponse.match(/\[[\s\S]*\]/) ||
                aiResponse.match(/\{[\s\S]*\}/);

            if (jsonMatch) {
                const parsedContent = JSON.parse(jsonMatch[1] || jsonMatch[0]);
                newCards = parsedContent.flashcards || parsedContent;
            } else {
                throw new Error("Invalid output format from AI");
            }
        }

        if (!Array.isArray(newCards)) {
            throw new Error("AI did not return an array");
        }

        return (newCards as FlashcardAISchema[]).slice(0, amount).map((c) => ({
            question: JSON.stringify({
                text: c.question?.text || "",
                type: c.question?.type || "text",
            }),
            answer: JSON.stringify({
                correct: c.answer?.correct || "",
                explanation: c.answer?.explanation || "",
            }),
        }));
    }
}
