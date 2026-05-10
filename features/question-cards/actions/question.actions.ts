"use server";

import { prisma } from "@/lib/prisma";
import { Prisma, Question, Option, QuestionType } from "@prisma/client";
import { revalidatePath } from "next/cache";
import {
  createQuestionSchema,
  updateQuestionSchema,
  isDocEmpty,
} from "@/schemas/question.schema";

// ACTION: GET QUESTIONS BY TOPIC ID

export async function getQuestionsByTopicId(topicId: number) {
  return await prisma.question.findMany({
    where: {
      topic_id: topicId,
      is_active: true,
    },
    orderBy: {
      created_at: "asc",
    },
    include: {
      options: {
        orderBy: {
          display_order: "asc",
        },
      },
    },
  });
}

// ACTION: GET QUESTIONS BY MULTIPLE TOPIC IDS (Proportional Random Fetch)

export async function getQuestionsByTopicIds(
  topicIds: number[],
  limit?: number,
  studentId?: number,
  questionTypes: QuestionType[] = ["MCQ"]
) {
  if (!topicIds.length) return [];

  // 1. Fetch weak questions from WrongQuestionPool (up to 10% of limit)
  let poolQuestions: any[] = [];
  if (studentId && limit) {
    const poolLimit = limit < 10 ? 1 : Math.floor(limit * 0.1);
    if (poolLimit > 0) {
      const wrongPoolEntries = await prisma.wrongQuestionPool.findMany({
        where: {
          studentId,
          topicId: { in: topicIds },
          question: {
            type: { in: questionTypes }
          }
        },
        orderBy: { accuracy: "asc" },
        take: poolLimit,
        include: {
          question: {
            include: { options: { orderBy: { display_order: "asc" } } },
          },
        },
      });
      poolQuestions = wrongPoolEntries.map((entry) => entry.question);
    }
  }

  const poolQuestionIds = poolQuestions.map((q) => q.id);

  // 2. Fetch regular questions (excluding the ones already picked from the pool)
  const result = await fetchProportionalQuestions(
    topicIds,
    limit ? limit - poolQuestions.length : 0,   // remaining limit after pool questions
    poolQuestionIds,                // exclude already picked pool questions
    questionTypes
  );

  // 3. Final Shuffle (combining pool and regular)
  return [
    ...poolQuestions.map(q => ({ ...q, isFromWrongPool: true })), 
    ...result.map(q => ({ ...q, isFromWrongPool: false }))
  ];
}

async function fetchProportionalQuestions(
  topicIds: number[],
  limit: number,
  excludeIds: string[] = [],
  questionTypes: QuestionType[] = ["MCQ"]
): Promise<(Question & { options: Option[] })[]> {
  if (limit <= 0) return [];
  const perTopic = Math.ceil(limit / topicIds.length);

  // Build exclude clause safely
  const excludeClause = excludeIds.length
    ? Prisma.sql`AND q.question_id != ALL(${excludeIds}::text[])`
    : Prisma.sql``;                                       // no exclude clause if empty

  const questions = await prisma.$queryRaw<(Question & { options: Option[] })[]>`
    WITH RankedQuestions AS (
      SELECT
        q.question_id,
        q.topic_id,
        q.question_type,
        q.content,
        q.explanation,
        q.is_active,
        q.created_at,
        q.updated_at,
        ROW_NUMBER() OVER (
          PARTITION BY q.topic_id
          ORDER BY RANDOM()
        ) AS rn
      FROM "Question" q
      WHERE q.topic_id = ANY(${topicIds}::int[])
        AND q.is_active = true
        AND q.question_type = ANY(${questionTypes}::"QuestionType"[])
        ${excludeClause}
    )
    SELECT 
      rq.question_id AS "id",
      rq.topic_id,
      rq.question_type AS "type",
      rq.content,
      rq.explanation,
      rq.is_active,
      rq.created_at,
      rq.updated_at,
      COALESCE(
        json_agg(
          json_build_object(
            'id', o.option_id,
            'question_id', o.question_id,
            'content', o.content,
            'isCorrect', o.is_correct,
            'display_order', o.display_order,
            'created_at', o.created_at
          ) ORDER BY o.display_order ASC
        ) FILTER (WHERE o.option_id IS NOT NULL),
        '[]'::json
      ) AS "options"
    FROM RankedQuestions rq
    LEFT JOIN "Option" o ON rq.question_id = o.question_id
    WHERE rq.rn <= ${perTopic}
    GROUP BY 
      rq.question_id, rq.topic_id, rq.question_type, rq.content, rq.explanation, rq.is_active, rq.created_at, rq.updated_at, rq.rn
    ORDER BY RANDOM()
    LIMIT ${limit}
  `;

  return questions;
}

// ACTION: CREATE QUESTION

export async function createQuestion(input: {
  topicId: number;
  type: QuestionType;
  content: string;
  explanation: string | null;
  options: { content: string; isCorrect: boolean }[];
}) {
  // Step 1 — Parse strings back to plain objects
  // Strings are used to pass TipTap JSON safely through React's flight serializer
  // without attrs (textAlign etc.) being stripped
  const parsedInput = {
    topicId: input.topicId,
    type: input.type,
    content: JSON.parse(input.content),
    explanation: input.explanation ? JSON.parse(input.explanation) : null,
    options: input.options.map((opt) => ({
      content: JSON.parse(opt.content),
      isCorrect: opt.isCorrect,
    })),
  };

  // Step 2 — Zod validation
  const parsed = createQuestionSchema.safeParse(parsedInput);
  if (!parsed.success) {
    console.error("createQuestion validation failed:", parsed.error.flatten());
    throw new Error("Invalid question data: " + JSON.stringify(parsed.error.flatten()));
  }

  const { topicId, type, content, explanation, options } = parsed.data;

  // Step 3 — Type-specific correctness rules
  if (type === "MCQ") {
    const correctCount = options.filter((o) => o.isCorrect).length;
    if (correctCount !== 1) {
      throw new Error("MCQ must have exactly one correct option");
    }
  }

  if (type === "MSQ") {
    const hasCorrect = options.some((o) => o.isCorrect);
    if (!hasCorrect) {
      throw new Error("MSQ must have at least one correct option");
    }
  }

  if (type === "TRUE_FALSE") {
    const correctCount = options.filter((o) => o.isCorrect).length;
    if (correctCount !== 1) {
      throw new Error("True/False must have exactly one correct answer");
    }
  }

  // Step 4 — Normalize blank explanation to null
  const normalizedExplanation = explanation && !isDocEmpty(explanation) ? explanation : null;

  // Step 5 — Save to DB
  const question = await prisma.question.create({
    data: {
      topic_id: topicId,
      type,
      content: content as Prisma.InputJsonValue,
      explanation: normalizedExplanation as Prisma.InputJsonValue,
      options: {
        create: options.map((opt, i) => ({
          content: opt.content as Prisma.InputJsonValue,
          isCorrect: opt.isCorrect,
          display_order: i,
        })),
      },
    },
    include: {
      options: { orderBy: { display_order: "asc" } },
    },
  });

  // Mark topic as having a quiz (no-op if already set)
  await prisma.topic.update({ where: { id: topicId, hasQuiz: false }, data: { hasQuiz: true } });

  revalidatePath("/mcq/create");
  return question;
}

// ACTION: UPDATE QUESTION

export async function updateQuestion(input: {
  id: string;
  content: string;
  explanation: string | null;
  options: { content: string; isCorrect: boolean }[];
}) {
  // Step 1 — Parse strings back to plain objects
  const parsedInput = {
    id: input.id,
    content: JSON.parse(input.content),
    explanation: input.explanation ? JSON.parse(input.explanation) : null,
    options: input.options.map((opt) => ({
      content: JSON.parse(opt.content),
      isCorrect: opt.isCorrect,
    })),
  };

  // Step 2 — Zod validation
  const parsed = updateQuestionSchema.safeParse(parsedInput);
  if (!parsed.success) {
    console.error("updateQuestion validation failed:", parsed.error.flatten());
    throw new Error("Invalid question data: " + JSON.stringify(parsed.error.flatten()));
  }

  const { id, content, explanation, options } = parsed.data;

  // Step 3 — Fetch existing type for rule enforcement
  const existing = await prisma.question.findUnique({
    where: { id },
    select: { type: true },
  });

  if (!existing) throw new Error("Question not found");

  if (existing.type === "MCQ") {
    const correctCount = options.filter((o) => o.isCorrect).length;
    if (correctCount !== 1) {
      throw new Error("MCQ must have exactly one correct option");
    }
  }

  if (existing.type === "MSQ") {
    const hasCorrect = options.some((o) => o.isCorrect);
    if (!hasCorrect) {
      throw new Error("MSQ must have at least one correct option");
    }
  }

  // Step 4 — Normalize blank explanation to null
  const normalizedExplanation = explanation && !isDocEmpty(explanation) ? explanation : null;

  // Step 5 — Save to DB (delete options then recreate atomically)
  await prisma.$transaction(async (tx) => {
    await tx.option.deleteMany({ where: { question_id: id } });

    await tx.question.update({
      where: { id },
      data: {
        content: content as Prisma.InputJsonValue,
        explanation: normalizedExplanation as Prisma.InputJsonValue,
      },
    });

    for (const [i, opt] of options.entries()) {
      await tx.option.create({
        data: {
          question_id: id,
          content: opt.content as Prisma.InputJsonValue,
          isCorrect: opt.isCorrect,
          display_order: i,
        },
      });
    }
  });

  revalidatePath("/mcq/create");
}

// ACTION: DELETE QUESTION

export async function deleteQuestion(id: string) {
  if (!id || typeof id !== "string") {
    throw new Error("Valid question ID is required");
  }

  await prisma.$transaction(async (tx) => {
    const question = await tx.question.delete({ where: { id } });
    // Clear hasQuiz only if no active questions remain for this topic
    await tx.topic.updateMany({
      where: { id: question.topic_id, questions: { none: { is_active: true } } },
      data: { hasQuiz: false },
    });
  });

  revalidatePath("/mcq/create");
}
