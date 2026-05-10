import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getStartOfToday(): Date {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
}

export function formatDate(date: Date): string {
  return date.toISOString().split("T")[0];
}

// Simple deterministic pseudo-random function using a seed
export function getRandomMessageIndex(arrayLength: number, seed: number = Date.now()): number {
  const x = Math.sin(seed) * 10000;
  return Math.floor((x - Math.floor(x)) * arrayLength);
}

export function generateRandom8DigitNumber(): string {
  const min = 10000000;
  const max = 99999999;
  return (Math.floor(Math.random() * (max - min + 1)) + min).toString();
}

/**
 * Safely parse JSON from a fetch Response. Returns null if the response
 * is HTML (e.g. 404/500 page) or invalid JSON, avoiding "Unexpected token '<'" errors.
 */
export async function parseJsonSafe<T>(res: Response): Promise<T | null> {
  const text = await res.text();
  const trimmed = text.trim();
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
    try {
      return JSON.parse(text) as T;
    } catch {
      return null;
    }
  }
  return null;
}

/**
 * Safely convert value to lowercase string. Returns empty string if null/undefined.
 * Prevents "Cannot read property 'toLowerCase' of undefined" errors.
 */
export function safeToLower(value: any): string {
  if (value == null) return '';
  return String(value).toLowerCase();
}

