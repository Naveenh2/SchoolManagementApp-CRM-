import OpenAI from "openai";
import { logger } from "@/lib/logger";

if (!process.env.OPENAI_API_KEY) {
  logger.warn("OPENAI_API_KEY is not defined in the environment variables.");
}

export const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});