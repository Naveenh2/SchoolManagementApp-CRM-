"use client";

import { useEffect, useState } from "react";
import { parseJsonSafe } from "@/lib/utils";
import { TypographyContext, TypographySettings } from "./TypographyContext";

export function TypographyProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [settings, setSettings] = useState<TypographySettings>({
    fontSize: 16,
    lineHeight: 1.5,
  });

  // Load settings from API on mount
  useEffect(() => {
    const loadSettings = async () => {
      try {
        const res = await fetch("/api/user-preferences");
        if (!res.ok) return;

        const data = await parseJsonSafe<{ fontSize?: number; lineHeight?: number }>(res);
        if (data) {
          setSettings({
            fontSize: data.fontSize || 16,
            lineHeight: data.lineHeight || 1.5,
          });
        }
      } catch (err) {
        console.error("Failed to load typography settings", err);
      }
    };

    loadSettings();
  }, []);

  const updateFont = (delta: number) => {
    setSettings((prev) => ({
      ...prev,
      fontSize: Math.min(28, Math.max(12, prev.fontSize + delta)),
    }));
  };

  const updateSpacing = (delta: number) => {
    setSettings((prev) => ({
      ...prev,
      lineHeight: Math.min(2.4, Math.max(1, prev.lineHeight + delta)),
    }));
  };

  const reset = () => {
    setSettings({
      fontSize: 16,
      lineHeight: 1.5,
    });
  };

  const save = async () => {
    await fetch("/api/user-preferences", {
      method: "POST",
      body: JSON.stringify(settings),
      headers: {
        "Content-Type": "application/json",
      },
    });
  };

  return (
    <TypographyContext.Provider
      value={{
        settings,
        updateFont,
        updateSpacing,
        reset,
        save,
      }}
    >
      {children}
    </TypographyContext.Provider>
  );
}

