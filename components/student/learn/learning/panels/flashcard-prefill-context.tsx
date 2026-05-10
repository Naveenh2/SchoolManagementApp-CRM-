"use client";

import * as React from "react";
import { useCallback, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

interface FlashcardPrefillContextValue {
  pendingQuestion: string | null;
  addToFlashcard: (text: string) => void;
  clearPendingQuestion: () => void;
}

const FlashcardPrefillContext = React.createContext<FlashcardPrefillContextValue | null>(null);

export function FlashcardPrefillProvider({ children }: { children: React.ReactNode }) {
  const [pendingQuestion, setPendingQuestion] = useState<string | null>(null);
  const router = useRouter();
  const pathname = usePathname();

  const addToFlashcard = useCallback(
    (text: string) => {
      setPendingQuestion(text);
      if (pathname) {
        const url = new URL(pathname, window.location.origin);
        url.searchParams.set("tab", "flashcards");
        router.replace(url.pathname + url.search);
      }
    },
    [router, pathname],
  );

  const clearPendingQuestion = useCallback(() => setPendingQuestion(null), []);

  return (
    <FlashcardPrefillContext.Provider value={{ pendingQuestion, addToFlashcard, clearPendingQuestion }}>
      {children}
    </FlashcardPrefillContext.Provider>
  );
}

/** Returns null when used outside a FlashcardPrefillProvider (e.g. public page viewer). */
export function useFlashcardPrefill(): FlashcardPrefillContextValue | null {
  return React.useContext(FlashcardPrefillContext);
}
