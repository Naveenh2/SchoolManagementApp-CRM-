import type { Topic as ProgressBadgeTopic } from "@/components/student/learn/learning/panels/TopicProgressBadge";
import type { ClassSubjectWithContent } from "@/lib/contentMetadata/data";

type Book = ClassSubjectWithContent["books"][number];
type Chapter = Book["chapters"][number];
type Topic = Chapter["topics"][number];

export type TopicMetadata = {
  grade: number | null;
  subject: string | null;
  textbookName: string | null;
  chapter: string | null;
  title: string | null;
};

export function firstPageOfTopic(topic: Topic) {
  if (topic.pages.length === 0) return null;
  return [...topic.pages].sort((a, b) => (a.page_order ?? 0) - (b.page_order ?? 0))[0];
}

export function topicProgressPercent(topic: Topic): number {
  if (topic.pages.length === 0) return 0;
  const published = topic.pages.filter((p) => p.is_published).length;
  return Math.round((published / topic.pages.length) * 100);
}

/** Maps CMS topic + page publish state to the progress shape used by `LeftPanel` / `TopicProgressBadge`. */
export function mapContentTopicToProgressTopic(topic: Topic): ProgressBadgeTopic {
  const pct = topicProgressPercent(topic);
  const progress: ProgressBadgeTopic["progress"] =
    pct === 0 ? "not_started" : pct === 100 ? "completed" : "in_progress";
  return { id: topic.id, title: topic.title, progress, progressPercent: pct, icon_key: topic.icon_key };
}

export function allTopicsFromBook(book: Book): Topic[] {
  return book.chapters.flatMap((ch) => ch.topics);
}

export function getInitialTopicId(book: Book): number | null {
  const topics = allTopicsFromBook(book);
  const firstWithPage = topics.find((t) => firstPageOfTopic(t));
  return firstWithPage?.id ?? topics[0]?.id ?? null;
}

export function getInitialExpandedChapterId(book: Book, topicId: number | null): number | null {
  if (topicId) {
    const chapter = book.chapters.find((ch) => ch.topics.some((t) => t.id === topicId));
    if (chapter) return chapter.id;
  }
  const firstWithTopic = book.chapters.find((ch) => ch.topics.length > 0);
  return firstWithTopic?.id ?? null;
}

export function getTopicMetadata(
  book: Book,
  classSubject: ClassSubjectWithContent,
  topicId: number | null,
): TopicMetadata | null {
  if (!topicId) return null;
  for (const chapter of book.chapters) {
    const topic = chapter.topics.find((t) => t.id === topicId);
    if (topic) {
      return {
        grade: classSubject.class_id,
        subject: classSubject.subject.name,
        textbookName: book.title,
        chapter: chapter.title,
        title: topic.title,
      };
    }
  }
  return null;
}
