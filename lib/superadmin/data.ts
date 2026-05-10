import { prisma } from "@/lib/prisma";
import { ReactionType, Role } from "@prisma/client";

export type SuperAdminStats = {
  totalSchools: number;
  totalAdmins: number;
  totalPrincipals: number;
  totalTeachers: number;
  totalStudents: number;
  totalUsers: number;
};

export type TopicFeedbackOverview = {
  id: number;
  title: string;
  bookTitle: string;
  chapterTitle: string;
  likes: number;
  dislikes: number;
  total: number;
  dislikeRatio: number;
  actionNeeded: boolean;
};

export type BookFeedbackGroup = {
  bookTitle: string;
  topics: TopicFeedbackOverview[];
  totalLikes: number;
  totalDislikes: number;
};

export async function fetchSuperAdminStats(): Promise<SuperAdminStats> {
  const [totalSchools, userCounts] = await Promise.all([
    prisma.school.count(),
    prisma.user.groupBy({
      by: ["role"],
      _count: { _all: true },
    }),
  ]);

  const roleMap = userCounts.reduce<Partial<Record<Role, number>>>((acc, item) => {
    acc[item.role] = item._count._all;
    return acc;
  }, {});

  const totalUsers = userCounts.reduce((sum, item) => sum + item._count._all, 0);
  const totalAdmins = roleMap[Role.admin] ?? 0;
  const totalPrincipals = roleMap[Role.principal] ?? 0;
  const totalTeachers = roleMap[Role.teacher] ?? 0;
  const totalStudents = roleMap[Role.student] ?? 0;

  return {
    totalSchools,
    totalAdmins,
    totalPrincipals,
    totalTeachers,
    totalStudents,
    totalUsers,
  };
}

export async function fetchTopicFeedbackOverview(): Promise<TopicFeedbackOverview[]> {
  const feedbackData = await prisma.topic.findMany({
    select: {
      id: true,
      title: true,
      curr_version: true,
      chapter: {
        select: {
          title: true,
          book: {
            select: { title: true },
          },
        },
      },
      feedbacks: {
        select: {
          reaction: true,
          curr_version: true,
        },
      },
    },
  });

  const processed = feedbackData
    .map((topic) => {
      const previousVersion = Math.max(topic.curr_version - 1, 1);
      const relevantFeedback = topic.feedbacks.filter(
        (f) =>
          f.curr_version === topic.curr_version ||
          f.curr_version === previousVersion
      );
      const likes = relevantFeedback.filter((f) => f.reaction === ReactionType.LIKE).length;
      const dislikes = relevantFeedback.filter((f) => f.reaction === ReactionType.DISLIKE).length;
      const total = likes + dislikes;
      const dislikeRatio = total > 0 ? dislikes / total : 0;

      return {
        id: topic.id,
        title: topic.title,
        bookTitle: topic.chapter.book.title,
        chapterTitle: topic.chapter.title,
        likes,
        dislikes,
        total,
        dislikeRatio,
        actionNeeded: dislikeRatio >= 0.5,
      };
    })
    .filter((t) => t.total > 0)
    .sort((a, b) => b.dislikes - a.dislikes);

  return processed;
}

export async function fetchGroupedTopicFeedbackOverview(
  page: number = 1,
  pageSize: number = 5
): Promise<{ groups: BookFeedbackGroup[]; totalBooks: number }> {
  // Get all feedback data first
  const allFeedback = await fetchTopicFeedbackOverview();

  // Group by bookTitle
  const groupsMap = allFeedback.reduce<Record<string, BookFeedbackGroup>>((acc, topic) => {
    if (!acc[topic.bookTitle]) {
      acc[topic.bookTitle] = {
        bookTitle: topic.bookTitle,
        topics: [],
        totalLikes: 0,
        totalDislikes: 0,
      };
    }
    acc[topic.bookTitle].topics.push(topic);
    acc[topic.bookTitle].totalLikes += topic.likes;
    acc[topic.bookTitle].totalDislikes += topic.dislikes;
    return acc;
  }, {});

  const allGroups = Object.values(groupsMap).sort((a, b) => b.totalDislikes - a.totalDislikes);
  const totalBooks = allGroups.length;

  // Manual pagination for the proof of concept
  const paginatedGroups = allGroups.slice((page - 1) * pageSize, page * pageSize);

  return {
    groups: paginatedGroups,
    totalBooks,
  };
}

export type DetailedFeedback = {
  id: number;
  reaction: ReactionType;
  comment: string;
  created_at: Date;
};

export async function fetchTopicDetailedFeedback(topicId: number): Promise<DetailedFeedback[]> {
  const topic = await prisma.topic.findUnique({
    where: { id: topicId },
    select: { curr_version: true },
  });
  if (!topic) return [];

  const previousVersion = Math.max(topic.curr_version - 1, 1);

  return await prisma.topicFeedback.findMany({
    where: {
      topic_id: topicId,
      curr_version: {
        in: [topic.curr_version, previousVersion],
      },
    },
    orderBy: { created_at: "desc" },
  });
}

export async function fetchTopicFeedbackCounts(topicId: number): Promise<{ likes: number; dislikes: number }> {
  const topic = await prisma.topic.findUnique({
    where: { id: topicId },
    select: { curr_version: true },
  });
  if (!topic) return { likes: 0, dislikes: 0 };

  const previousVersion = Math.max(topic.curr_version - 1, 1);

  const feedback = await prisma.topicFeedback.groupBy({
    by: ["reaction"],
    where: {
      topic_id: topicId,
      curr_version: {
        in: [topic.curr_version, previousVersion],
      },
    },
    _count: { _all: true },
  });

  const counts = { likes: 0, dislikes: 0 };
  for (const item of feedback) {
    if (item.reaction === ReactionType.LIKE) counts.likes = item._count._all;
    if (item.reaction === ReactionType.DISLIKE) counts.dislikes = item._count._all;
  }
  return counts;
}
