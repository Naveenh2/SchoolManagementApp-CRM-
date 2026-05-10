import { GoogleGenerativeAI } from "@google/generative-ai";
import OpenAI from "openai";
import { prisma } from "@/lib/prisma";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");
const geminiModel = genAI.getGenerativeModel(
  { model: process.env.GEMINI_MODEL ?? "gemini-2.0-flash" },
  { apiVersion: "v1beta" },
);
const openai =
  process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.trim().length > 0
    ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
    : null;

function buildSummaryPrompt(title: string, content: string): string {
  return `You are an educational assistant for Prepdha School.
Generate a concise topic summary for "${title}".
Rules:
- Return at most 5 bullet points.
- Focus on key concepts, definitions, and important takeaways.
- Keep each bullet short and student-friendly.
- Do not include any text before or after the bullets.

Content:
${content}`;
}

export async function regenerateTopicSummary(topicId: number): Promise<string | null> {
  const topic = await prisma.topic.findUnique({
    where: { id: topicId },
    select: {
      id: true,
      title: true,
      page: { where: { is_published: true }, select: { content_text: true } },
    },
  });

  if (!topic) return null;

  const allContent = topic.page
    .map((p) => p.content_text)
    .filter((text): text is string => Boolean(text))
    .join("\n\n");

  if (!allContent.trim()) {
    await prisma.topic.update({
      where: { id: topicId },
      data: { summary: null },
    });
    return null;
  }

  const prompt = buildSummaryPrompt(topic.title, allContent);
  let generated = "";
  try {
    const result = await geminiModel.generateContent(prompt);
    generated = result.response.text().trim();
  } catch (geminiErr) {
    if (!openai) throw geminiErr;
    const completion = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL ?? "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.2,
    });
    generated = (completion.choices[0]?.message?.content ?? "").trim();
  }

  if (!generated) return null;

  await prisma.topic.update({
    where: { id: topicId },
    data: { summary: generated },
  });

  return generated;
}
