"use client";

import { createContext } from "react";

export interface TypographySettings {
  fontSize: number;
  lineHeight: number;
}

export interface TypographyContextType {
  settings: TypographySettings;
  updateFont: (delta: number) => void;
  updateSpacing: (delta: number) => void;
  reset: () => void;
  save: () => Promise<void>;
}

export const TypographyContext =
  createContext<TypographyContextType | null>(null);

