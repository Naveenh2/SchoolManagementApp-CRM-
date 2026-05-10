import { promises as fs } from "fs";
import { join } from "path";
import { prisma } from "@/lib/prisma";


export interface IContentProvider {
    getContent(params?: Record<string, unknown>): Promise<string>;
}

export class FileContentProvider implements IContentProvider {
    async getContent(): Promise<string> {
        const topicFilePath = join(
            process.cwd(),
            "app",
            "api",
            "flashcard",
            "generate-ai-flashcards",
            "topic.html",
        );
        try {
            const content = await fs.readFile(topicFilePath, "utf8");
            return content;
        } catch (error) {
            console.error("Error reading topic.html:", error);
            throw new Error("Failed to read context file (topic.html)");
        }
    }
}

// DatabaseContentProvider for fetching Page text content
export class DatabaseContentProvider implements IContentProvider {
    async getContent(params?: { topicId: number }): Promise<string> {
        if (!params?.topicId) {
            throw new Error("topicId is required for DatabaseContentProvider");
        }

        try {
            const pages = await prisma.page.findMany({
                where: {
                    topic_id: params.topicId,
                    is_published: true, // Optional: Only fetch published pages
                },
                orderBy: {
                    page_order: 'asc'
                },
                select: {
                    content_text: true
                }
            });

            if (!pages || pages.length === 0) {
                return "No content available for this topic.";
            }

            const concatenatedContent = pages
                .map(page => page.content_text)
                .filter(text => text && text.trim().length > 0)
                .join("\n\n---\n\n");

            return concatenatedContent;
        } catch (error) {
            console.error("Error reading topic pages from database:", error);
            throw new Error("Failed to read context from database");
        }
    }
}
