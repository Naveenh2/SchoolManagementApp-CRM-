import { GoogleGenerativeAI, HarmCategory, HarmBlockThreshold } from "@google/generative-ai";
import { logger } from "@/lib/logger";

function getGenAI() {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        logger.warn("GEMINI_API_KEY is not set in environment variables.");
    }
    return new GoogleGenerativeAI(apiKey || "");
}

/**
 * Uses Gemini AI to transform raw textbook content into a structured hierarchical JSON.
 * Returns a brain-map ready structure with id, label, summary, and children.
 */
export async function generateMindMap(prompt: string) {
    try {
        const genAI = getGenAI();
        const model = genAI.getGenerativeModel({ 
            model: "gemini-2.5-flash", // Updated to supported version
            safetySettings: [
                { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_NONE },
                { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_NONE },
                { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_NONE },
                { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_NONE }
            ]
        });
        const result = await model.generateContent(prompt);
        const response = await result.response;
        const text = response.text();

        // Extract JSON from the markdown block if Gemini wraps it
        const jsonMatch = text.match(/```json\n([\s\S]*)\n```/) || text.match(/{[\s\S]*}/);
        const jsonString = jsonMatch ? jsonMatch[1] || jsonMatch[0] : text;

        return JSON.parse(jsonString);
    } catch (error) {
        logger.error({ err: error }, "Gemini Generation Error");
        throw error;
    }
}

export async function generateText(prompt: string) {
    try {
        const genAI = getGenAI();
        const model = genAI.getGenerativeModel({ 
            model: "gemini-2.5-flash",
            safetySettings: [
                { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_NONE },
                { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_NONE },
                { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_NONE },
                { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_NONE }
            ]
        });
        const result = await model.generateContent(prompt);
        const response = await result.response;
        return response.text().trim();
    } catch (error) {
        logger.error({ err: error }, "Gemini Generation Error");
        throw error;
    }
}
