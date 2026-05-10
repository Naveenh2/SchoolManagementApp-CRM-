import { NextResponse } from "next/server";
import loadEnUs from "dictionary-en-us";
import nspell from "nspell";

let spell: ReturnType<typeof nspell> | null = null;

const dictPromise = new Promise<ReturnType<typeof nspell>>((resolve, reject) => {
  loadEnUs((err, dict) => {
    if (err) {
      reject(err);
      return;
    }
    if (!dict) {
      reject(new Error("English dictionary load returned null"));
      return;
    }
    try {
      const instance = nspell(dict);
      spell = instance;
      resolve(instance);
    } catch (e) {
      reject(e instanceof Error ? e : new Error(String(e)));
    }
  });
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { texts } = body;

    if (!Array.isArray(texts)) {
      return NextResponse.json({ error: "Invalid payload, expected array of texts" }, { status: 400 });
    }

    if (!spell) {
      await dictPromise;
    }

    if (!spell) {
      return NextResponse.json({ error: "Dictionary not loaded" }, { status: 500 });
    }

    const results = texts.map((t: unknown) => {
      if (!t || typeof t !== "object" || !("text" in t) || typeof (t as { text: unknown }).text !== "string") {
        return { pos: -1, mistakes: [] as { word: string; offset: number; length: number }[] };
      }
      const { text, pos } = t as { text: string; pos: number };
      const mistakes: { word: string; offset: number; length: number }[] = [];
      const regex = /[a-zA-Z]+/g;
      let match: RegExpExecArray | null;

      while ((match = regex.exec(text)) !== null) {
        const word = match[0];
        if (!spell!.correct(word)) {
          mistakes.push({
            word,
            offset: match.index,
            length: word.length,
          });
        }
      }

      return { pos, mistakes };
    });

    const allMistakes = results.some((r) => r.mistakes.length > 0);
    const plainText = texts
      .filter((t: unknown) => t && typeof t === "object" && "text" in t && typeof (t as { text: unknown }).text === "string")
      .map((t: { text: string }) => t.text)
      .join(" ");
    const wordCount =
      plainText.trim().length === 0 ? 0 : plainText.trim().split(/\s+/).filter((w) => w.length > 0).length;
    const hasWordLimitError = wordCount > 700;

    return NextResponse.json({
      results,
      hasSpellErrors: allMistakes,
      hasWordLimitError,
      wordCount,
    });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
