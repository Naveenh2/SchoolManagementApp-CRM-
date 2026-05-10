import { prisma } from "@/lib/prisma";
import { logger } from "../logger";
import { unstable_cache } from "next/cache";

/* =========================================
   CLASSES
========================================= */

export const fetchClasses = unstable_cache(
  async () => {
    try {
      return await prisma.class.findMany();
    } catch (error) {
      logger.error(`Database Error: ${error}`);
      throw new Error("Failed to fetch Classes");
    }
  },
  ["classes"],
  { tags: ["classes"] }
);

/* =========================================
   BOARDS
========================================= */

export const fetchBoards = unstable_cache(
  async () => {
    try {
      return await prisma.board.findMany();
    } catch (error) {
      logger.error(`Database Error: ${error}`);
      throw new Error("Failed to fetch Boards");
    }
  },
  ["boards"],
  { tags: ["boards"] }
);

/* =========================================
   SUBJECTS
========================================= */

export const fetchSubjects = unstable_cache(
  async () => {
    try {
      return await prisma.subject.findMany();
    } catch (error) {
      logger.error(`Database Error: ${error}`);
      throw new Error("Failed to fetch Subjects");
    }
  },
  ["subjects"],
  { tags: ["subjects"] }
);

/* =========================================
   CLASS SUBJECTS
========================================= */

export const fetchClassSubjects = unstable_cache(
  async () => {
    try {
      return await prisma.classSubject.findMany();
    } catch (error) {
      logger.error(`Database Error: ${error}`);
      throw new Error("Failed to fetch Class Subjects");
    }
  },
  ["class-subjects"],
  { tags: ["class-subjects"] }
);

/* =========================================
   SCHOOL BY KEYWORD (SAFE TO CACHE)
========================================= */

export const getSchoolByKeyword = unstable_cache(
  async (keyword: string) => {
    try {
      return await prisma.school.findUnique({
        where: { keyword },
      });
    } catch (error) {
      logger.error(`Database Error: ${error}`);
      throw new Error("Failed to fetch school by keyword");
    }
  },
  ["school-by-keyword"],
  { tags: ["schools"] }
);

/* =========================================
   SCHOOL BY CUSTOM DOMAIN
========================================= */

export const getSchoolByCustomDomain = async (customDomain: string) => {
  const cachedFn = unstable_cache(
    async (domain: string) => {
      try {
        return await prisma.school.findUnique({
          where: { custom_domain: domain },
        });
      } catch (error) {
        logger.error(`Database Error: ${error}`);
        throw new Error("Failed to fetch school by custom domain");
      }
    },
    [`school-by-domain-${customDomain}`],
    { tags: ["schools", `school-${customDomain}`] }
  );

  return await cachedFn(customDomain);
};
