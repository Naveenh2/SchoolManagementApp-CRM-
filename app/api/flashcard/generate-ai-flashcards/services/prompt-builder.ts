import { Difficulty, FlashcardRequest } from "./types";

const DIFFICULTY_PROMPT_MAP: Record<Difficulty, string> = {
    easy: `
Difficulty: EASY
- Focus on clear, foundational concepts.
- Ask simple "What?" or "Who?" questions that establish a base understanding.
- Do not use overly complex vocabulary; write for a 6th-grade reading level.
- Provide highly encouraging, single-idea answers.`,

    medium: `
Difficulty: MEDIUM
- Focus on "How?" and "Why?" questions.
- Include cause-and-effect relationships or short comparisons.
- Move beyond rote memorization into conceptual understanding.
- Provide relatable, real-world examples in the answer if possible for middle schoolers.`,

    hard: `
Difficulty: HARD
- Require connecting multiple ideas from the text.
- Include application-based prompts ("If X happens, what happens to Y?").
- Focus on conceptual clarity and deeper reasoning.
- Use challenging but engaging scenarios suitable for an 8th-10th grade level.`,

    tricky: `
Difficulty: TRICKY
- Test edge cases and common misconceptions.
- Frame questions where the obvious answer might be wrong, requiring careful thought.
- Encourage deep recall by challenging the student's intuition.
- Explanations must be highly insightful, gently correcting the misconception.`,
};

export class PromptBuilder {
    static isValidDifficulty(d: string): d is Difficulty {
        return ["easy", "medium", "hard", "tricky"].includes(d);
    }

    buildSystemInstructions(req: FlashcardRequest, amount: number): string {
        const userModifiers: string[] = [];

        if (req.title?.trim()) {
            userModifiers.push(`Flashcard Set Title (for context): ${req.title.trim()}`);
        }
        if (req.topic?.trim()) {
            userModifiers.push(`Focus especially on content related to: ${req.topic.trim()}`);
        }
        if (this.constructor as typeof PromptBuilder && req.difficulty && PromptBuilder.isValidDifficulty(req.difficulty)) {
            userModifiers.push(DIFFICULTY_PROMPT_MAP[req.difficulty]);
        }
        if (req.userInstructions?.trim()) {
            userModifiers.push(`Additional instructions from the user:\n${req.userInstructions.trim()}`);
        }

        const modifierBlock = userModifiers.length > 0
            ? `\n\nUser preferences for this generation:\n${userModifiers.join("\n")}`
            : "";

        return `You are an expert cognitive learning designer and academic flashcard generator, specializing in highly engaging educational content for school students (6th to 10th grade).

CRITICAL RULES FOR GENERATING FLASHCARDS:
1. Target Audience: The language MUST be interactive, engaging, and easy to understand for middle and high school students. Make learning fun, clear, and relatable! Avoid dry wiki-style writing.
2. NotebookLM Cognitive Principles:
   - Make cards ATOMIC (exactly one core idea per card to prevent cognitive overload).
   - Avoid trivial, boring definitions; instead, highlight conceptual clarity.
   - Ask "Why?" and "How?" questions to promote deep thinking.
   - Include application-based prompts and relatable analogues when possible.
   - Balance factual knowledge with conceptual mastery.
   - Ensure the answer encourages active recall, not just recognition.
3. Strict Output Constraints:
   - Generate exactly ${amount} flashcards.
   - Return the output strictly as a JSON array of objects.
   - The "question" field must be an object: { "text": "The question text", "type": "text" }
   - The "answer" field must be an object: { "correct": "The short correct answer", "explanation": "A one -two line explanation" }
   - Do not wrap the JSON output in markdown code blocks. Output raw JSON only.
4. Grounding (No Hallucinations):
   - CRITICAL: Generate flashcards STRICTLY and ONLY from the provided CONTEXT. Do NOT use any external knowledge. If the topic isn't in the context, use what IS in the context.
${req.difficulty && PromptBuilder.isValidDifficulty(req.difficulty) ? `- Questions must match the requested difficulty level.` : ""}
${req.existingCards && req.existingCards.length > 0
                ? `\nDo NOT duplicate the following existing flashcards:\n${JSON.stringify(req.existingCards)}\n`
                : ""
            }${modifierBlock}`;
    }

    buildInputContent(context: string): string {
        return `CONTEXT (use ONLY this to generate flashcards):\n${context}`;
    }
}
