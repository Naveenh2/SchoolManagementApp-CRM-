import { NextRequest, NextResponse } from "next/server"; // Handles API request/response in Next.js
import { prisma } from "@/lib/prisma"; // Prisma ORM for database operations
import { getAuthUser } from "@/lib/auth/auth"; // Function to check logged-in user
import { generateMindMap } from "@/lib/ai/gemini"; // AI function to generate mind map
import { logger } from "@/lib/logger";

import { Prisma } from "@prisma/client"; // Prisma types for TypeScript safety

// Type defining structure of each node in mind map (tree structure)
type MindMapNode = {
  id: string;              // Unique ID of node
  label: string;           // Text shown in UI
  summary?: string;        // Optional summary text (from topic or AI)
  children: MindMapNode[]; // Nested child nodes
} & Prisma.JsonObject;

// Type for chapter data fetched from DB including topics and pages
type ChapterWithContent = Prisma.ChapterGetPayload<{
  include: {
    topics: {
      include: {
        page: {
          select: { content_text: true }; // Only fetch text content
        };
      };
    };
  };
}>;

// Structure of data sent to AI
interface TopicContent {
  id: number;
  title: string;
  content: string;
}

// API handler for GET request
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ chapterId: string }> }
) {
  let chapter: ChapterWithContent | null = null; // Store fetched chapter

  try {
    //  Step 1: Check authentication
    const session = await getAuthUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    //  Step 2: Extract and validate chapter ID
    const { chapterId: chapterIdStr } = await params;
    const chapterId = parseInt(chapterIdStr, 10);

    if (isNaN(chapterId)) {
      return NextResponse.json({ error: "Invalid chapter ID" }, { status: 400 });
    }

    //  Step 3: Fetch chapter with topics and their content (pages)
    chapter = await prisma.chapter.findUnique({
      where: { id: chapterId },
      include: {
        topics: {
          orderBy: { order_no: "asc" },
          include: {
            page: {
              where: { is_published: true },
              orderBy: { page_order: "asc" },
              select: { content_text: true },
            },
          },
        },
      },
    });

    //  If chapter not found
    if (!chapter) {
      return NextResponse.json({ error: "Chapter not found" }, { status: 404 });
    }

    // Step 4: Check if mind map already exists in DB (CACHING)
    if (chapter.mindmap_json) {
      const mindMap = chapter.mindmap_json as unknown as MindMapNode;
      
      // ENRICHMENT: Inject real-time summaries from the topics table into the cached JSON
      const summaryMap = new Map(chapter.topics.map(t => [`topic_${t.id}`, t.summary]));
      
      const enrich = (node: MindMapNode) => {
        if (!node) return;
        if (summaryMap.has(node.id)) {
          node.summary = summaryMap.get(node.id) || node.summary;
        }
        if (Array.isArray(node.children)) {
          node.children.forEach(enrich);
        }
      };
      enrich(mindMap);

      logger.info(`[MindMap] Serving cached data for chapter ${chapterId}`);
      return NextResponse.json({ 
        mindMap: mindMap,
        source: "database-cached-and-enriched", 
        usage: "fast-load" 
      });
    }

    // Step 5: Prepare clean content for AI
    const contentPayload: TopicContent[] = chapter.topics.map((topic) => {
        const fullContent = topic.page
            .map((p) => p.content_text?.trim()) // Clean text
            .filter(Boolean) // Remove empty/null values
            .join("\n\n"); // Combine pages into one string

        return {
            id: topic.id,
            title: topic.title,
            content: fullContent || "No detailed content provided yet." // Fallback content
        };
    });

    //Step 6: Create prompt for AI (Prompt Engineering)
    const prompt = `You are an expert pedagogical mind-map architect.
Your goal is to transform the educational content of a textbook chapter into a clean, hierarchical mind-map JSON structure for student visualization.

Chapter Title: "${chapter.title}"

CONTENT DATA (Topics & Detailed Explanations):
${contentPayload.map((t: TopicContent) => `TOPIC_DB_ID: topic_${t.id}\nTitle: ${t.title}\nDescription: ${t.content}`).join("\n\n---\n\n")}

REQUIRED JSON STRUCTURE RULES:
- The root node must have id: "root" and the chapter title as its label.
- Every node must have exactly: 
  - "id" (string, unique within the JSON)
  - "label" (string, concise summary, max 5-7 words)
  - "summary" (string, 1-2 sentences explaining this node deeply, generate this based on content)
  - "children" (array of child nodes, [] if no children)
- DO NOT use the word "text" as a key. Use ONLY "label" for the node title.
- For the level-1 children (Direct topics of the chapter), please set their "id" exactly as provided in the "TOPIC_DB_ID" field above (e.g., "topic_42").
- Provide a minimum of 2 and maximum of 5 sub-concepts for each major topic.

CRITICAL: Return ONLY the JSON object. No markdown snippets, no preamble.`;

    // Step 7: Call AI to generate mind map
    const mindMapData = await generateMindMap(prompt) as MindMapNode;

    //  Step 8: Save generated mind map in DB (for caching)
    await prisma.chapter.update({
      where: { id: chapterId },
      data: { mindmap_json: mindMapData }
    });

    // Step 9: Return generated mind map
    return NextResponse.json({ 
        mindMap: mindMapData, 
        source: "gemini-ai-generated-and-saved", // Indicates fresh AI generation
        usage: "chapter-context-generation" 
    });

  } catch (err) {
    //  Step 10: Handle errors safely
    const error = err instanceof Error ? err : new Error(String(err));
    logger.error({ err: error }, "Mind map AI API error");

    // Step 11: Fallback (if AI fails)
    const fallbackNode: MindMapNode = {
      id: "root",
      label: chapter?.title || "Chapter",
      children: (chapter?.topics || []).map((topic) => ({
        id: `topic_${topic.id}`, 
        label: topic.title,
        summary: topic.summary || "",
        children: [] 
      }))
    };

    //  Return fallback response with a 500 status so client knows it failed but still has data
    return NextResponse.json({ 
        mindMap: fallbackNode, 
        source: "database-generated-fallback", 
        usage: "fallback-generation-due-to-error",
        error: error.message
    }, { status: 500 });
  }
}