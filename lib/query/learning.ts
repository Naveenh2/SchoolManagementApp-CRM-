import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";

// Cache the topic lookup including its parent chapter and book
export const getCachedTopicContext = unstable_cache(
  async (id: number) => {
    const topic = await prisma.topic.findUnique({
      where: { id },
      include: {
        page:{
          where:{ is_published : true},
        },
        chapter: {
          include: { book: true },
        },
      },
    });
    return topic ? JSON.parse(JSON.stringify(topic)) : null;
  },
  ["topic-context"], // Next.js automatically appends 'id' argument to this key
  {
    revalidate: process.env.NODE_ENV === "development" ? 10 : Number(process.env.CACHE_TIMER) ,
    tags: ["curriculum"],
  },
);

// Cache the curriculum structure (all chapters and topics for a given book)
export const getCachedBookCurriculum = unstable_cache(
  async (bookId: number) => {
    const curriculum = await prisma.chapter.findMany({
      where: { book_id: bookId },
      orderBy: { order_no: "asc" },
      include: {
        topics: {
          orderBy: { order_no: "asc" },
        },
      },
    });
    return curriculum ? JSON.parse(JSON.stringify(curriculum)) : [];
  },
  ["book-curriculum"],
  {
    revalidate: process.env.NODE_ENV === "development" ? 10 : Number(process.env.CACHE_TIMER) ,
    tags: ["curriculum"],
  },
);
