  import { unstable_cache } from 'next/cache';
import { prisma } from '@/lib/prisma';

export const getCachedLatestChapterProgress = unstable_cache(
    async (userId: number, _schoolId: number) => {
        const record = await prisma.studentTopicProgress.findFirst({
            where: { student_id: userId },
            orderBy: { last_activity_at: 'desc' },
            include: { topic: { include: { chapter: true } } }
        });
        if (!record) return null;
        return {
            ...record,
            accuracy: record.accuracy ? record.accuracy.toNumber() : 0,
        };
    },
    ['chapter-latest-progress'],
    { tags: ['student-progress'] }
);

export const getCachedFirstAvailableBook = unstable_cache(
    async () => {
        return await prisma.book.findFirst({ orderBy: { id: 'asc' } });
    },
    ['chapter-first-book'],
    { tags: ['global-books'] }
);

/** Book metadata for the chapter route (progress uses {@link fetchTopicProgressSnapshotsForTopics} on the page). */
export const getCachedBookWithProgress = unstable_cache(
    async (bookId: number, _userId: number, _schoolId: number) => {
        const book = await prisma.book.findUnique({
            where: { id: bookId },
            include: {
                class_subject: { include: { subject: true } }
            }
        });

        if (!book) return null;

        return { book };
    },
    ['chapter-book-progress'],
    { tags: ['student-progress', 'global-books'] }
);
