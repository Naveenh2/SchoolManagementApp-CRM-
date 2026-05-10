import "@tiptap/core";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    mcq: {
      insertMcq: (options: {
        question: string | JSONContent;
        options: (string | JSONContent)[];
        correctAnswer: number;
        explanation: string | JSONContent;
      }) => ReturnType;
    };
    fillBlank: {
      insertFillBlank: (options: {
        question: string;
        answer: string;
        explanation: string;
        textParts?: string[];
        blanks?: unknown[];
      }) => ReturnType;
      checkAllBlanks: (currentPos?: number, currentValue?: string) => ReturnType;
    };
  }
}
