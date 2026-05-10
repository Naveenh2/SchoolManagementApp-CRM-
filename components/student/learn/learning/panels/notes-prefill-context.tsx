"use client";

import * as React from "react";
import { useCallback, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

interface NotesPrefillContextValue {
  pendingText: string | null;
  addToNotes: (text: string) => void;
  clearPendingText: () => void;
}

const NotesPrefillContext = React.createContext<NotesPrefillContextValue | null>(null);

export function NotesPrefillProvider({ children }: { children: React.ReactNode }) {
  const [pendingText, setPendingText] = useState<string | null>(null);
  const router = useRouter();
  const pathname = usePathname();

  const addToNotes = useCallback(
    (text: string) => {
      setPendingText(text);
      if (pathname) {
        const url = new URL(pathname, window.location.origin);
        url.searchParams.set("tab", "notes");
        router.replace(url.pathname + url.search);
      }
    },
    [router, pathname],
  );

  const clearPendingText = useCallback(() => setPendingText(null), []);

  return (
    <NotesPrefillContext.Provider value={{ pendingText, addToNotes, clearPendingText }}>
      {children}
    </NotesPrefillContext.Provider>
  );
}

/** Returns null when used outside a NotesPrefillProvider (e.g. public page viewer). */
export function useNotesPrefill(): NotesPrefillContextValue | null {
  return React.useContext(NotesPrefillContext);
}
