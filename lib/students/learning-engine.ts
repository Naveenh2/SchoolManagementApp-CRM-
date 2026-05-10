import { unstable_cache } from 'next/cache';
import { prisma } from '@/lib/prisma';

export const getCachedInitialLearningRoute = unstable_cache(
    async (userId: number, _schoolId: number) => {
        const lastProgress = await prisma.studentTopicProgress.findFirst({
            where: { student_id: userId },
            orderBy: { last_activity_at: 'desc' },
        });

        if (lastProgress) {
            return { topicId: lastProgress.topic_id };
        }

        const firstTopic = await prisma.topic.findFirst({
            orderBy: { id: 'asc' },
        });

        if (firstTopic) {
            return { topicId: firstTopic.id };
        }

        return null;
    },
    ['learning-initial-route'],
    { tags: ['student-progress', 'global-topics'] }
);

export const getCachedAllUserTopicProgress = unstable_cache(
    async (userId: number, _schoolId: number) => {
        const records = await prisma.studentTopicProgress.findMany({
            where: { student_id: userId }
        });
        
        // Strip Prisma Decimal instances before caching to prevent Next.js 15 serialization crashes
        return records.map(r => ({
            ...r,
            accuracy: r.accuracy ? r.accuracy.toNumber() : 0,
            last_activity_at: r.last_activity_at ? r.last_activity_at.toISOString() : null,
        }));
    },
    ['learning-all-topic-progress'],
    { tags: ['student-progress'] }
);

export const getCachedTopicFirstPage = unstable_cache(
    async (topicId: number) => {
        const page = await prisma.page.findFirst({
            where: { topic_id: topicId, is_published: true },
            orderBy: { page_order: 'asc' }
        });
        return page ? JSON.parse(JSON.stringify(page)) : null;
    },
    ['learning-topic-first-page'],
    { tags: ['topic-pages'] }
);

export const getCachedStudentPageProgress = unstable_cache(
    async (userId: number, _schoolId: number, pageId: number) => {
        const progress = await prisma.studentPageProgress.findUnique({
            where: {
                student_id_page_id: {
                    student_id: userId,
                    page_id: pageId
                }
            }
        });
        return progress ? JSON.parse(JSON.stringify(progress)) : null;
    },
    ['learning-page-progress'],
    { tags: ['student-progress'] }
);
