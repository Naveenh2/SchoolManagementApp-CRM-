/**
 * Comprehensive seed — populates every Prisma model for testing all features.
 * Models covered:
 * Board, School, Class, Subject, ClassSubject, SchoolClassSubject, User, UserPreference,
 * UserClassSubject, XpRule, Book, Chapter, Topic, Page, PageHistory, PageHighlight, PageComment,
 * StudentRevisionNote, Question, Option, Flashcard, StudentFlashcardState,
 * StudentGamificationState, StudentTopicProgress, StudentPageProgress, StudentTopicRevision,
 * TopicFeedback, ChatConversation, UserChatLimit, StudentXpLog, StudentDailyActivity,
 * StudentClassSubjectXp, Badge, StudentBadge.
 */

import {
  FlashcardScope,
  PrismaClient,
  QuestionType,
  ReactionType,
  ReviewQuality,
  Role,
  BadgeCategory,
  BadgeTier
} from "@prisma/client";
import { seedAvatars } from "./seed-avatars";
import { logger } from "@/lib/logger";
import { PrismaPg } from "@prisma/adapter-pg";
import { hashPassword } from "../lib/password";
import "dotenv/config";

const adapter = new PrismaPg({
  connectionString: process.env.DIRECT_URL ?? process.env.DATABASE_URL,
});
const prisma = new PrismaClient({ adapter });

// --- Helper Functions ---

function tiptapDoc(...paragraphs: string[]) {
  return {
    type: "doc",
    content: paragraphs.map((text) => ({
      type: "paragraph",
      content: [{ type: "text", text }],
    })),
  };
}

function paragraph(text: string) {
  return { type: "paragraph", content: [{ type: "text", text }] };
}

function calendarDate(daysFromNow: number) {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  d.setHours(0, 0, 0, 0);
  return d;
}

async function ensureMcq(
  topicId: number,
  stem: string,
  opts: { text: string; correct: boolean }[],
  explanation?: string,
) {
  const content = tiptapDoc(stem);
  let q = await prisma.question.findFirst({
    where: { topic_id: topicId, type: QuestionType.MCQ, content: { equals: content } },
  });
  if (!q) {
    q = await prisma.question.create({
      data: {
        topic_id: topicId,
        type: QuestionType.MCQ,
        content,
        explanation: explanation ? tiptapDoc(explanation) : undefined,
      },
    });
  }
  await prisma.option.deleteMany({ where: { question_id: q.id } });
  await prisma.option.createMany({
    data: opts.map((o, i) => ({
      question_id: q.id,
      content: paragraph(o.text),
      isCorrect: o.correct,
      display_order: i + 1,
    })),
  });
  return q;
}

// --- Domain Seeding Functions ---

async function seedCoreData() {
  logger.info("Seeding Core (Board, Class, Subject, XpRule, Badges)...");

  // Boards
  const boards = ["NCERT", "SSC", "CBSE"];
  const boardIds: Record<string, number> = {};
  for (const name of boards) {
    const b = await prisma.board.upsert({
      where: { name },
      update: {},
      create: { name }
    });
    boardIds[name] = b.id;
  }

  // Classes
  const classes = [
    { id: 6, name: "6th" },
    { id: 7, name: "7th" },
    { id: 8, name: "8th" },
    { id: 10, name: "10th" },
  ];
  for (const cls of classes) {
    await prisma.class.upsert({
      where: { id: cls.id },
      update: { name: cls.name },
      create: cls,
    });
  }

  // Subjects
  const subjects = ["Science", "Mathematics", "English", "History"];
  const scienceId = (await prisma.subject.upsert({
    where: { board_id_name: { board_id: boardIds.NCERT, name: "Science" } },
    update: {},
    create: { board_id: boardIds.NCERT, name: "Science" }
  })).id;

  const historyId = (await prisma.subject.upsert({
    where: { board_id_name: { board_id: boardIds.SSC, name: "History" } },
    update: {},
    create: { board_id: boardIds.SSC, name: "History" }
  })).id;

  // ClassSubjects
  const sci6Id = (await prisma.classSubject.upsert({
    where: { class_id_subject_id: { class_id: 6, subject_id: scienceId } },
    update: {},
    create: { class_id: 6, subject_id: scienceId }
  })).id;

  const hist10Id = (await prisma.classSubject.upsert({
    where: { class_id_subject_id: { class_id: 10, subject_id: historyId } },
    update: {},
    create: { class_id: 10, subject_id: historyId }
  })).id;

  // XP Rules
  const xpRules = [
    { activity_type: "LOGIN", activity_displayname: "Daily Login", xp_points: 3 },
    { activity_type: "REVISION_COMPLETE", activity_displayname: "Revision completed", xp_points: 5 },
    { activity_type: "TOPIC_COMPLETE", activity_displayname: "Topic completion", xp_points: 20 },
    { activity_type: "ANSWER_CORRECT", activity_displayname: "Correct answer", xp_points: 1 },
    { activity_type: "ANSWER_WRONG", activity_displayname: "Wrong answer", xp_points: -1 },
  ];
  for (const rule of xpRules) {
    await prisma.xpRule.upsert({
      where: { activity_type: rule.activity_type },
      update: { activity_displayname: rule.activity_displayname, xp_points: rule.xp_points },
      create: rule,
    });
  }

  // Badges
  const badges = [
    { name: 'First Step',           category: BadgeCategory.TOPIC,       tier: BadgeTier.BRONZE,  description: 'Complete your first topic',           xp_reward: 50   },
    { name: 'Topic Master',         category: BadgeCategory.TOPIC,       tier: BadgeTier.GOLD,    description: 'Complete 10 topics',                  xp_reward: 200  },
    { name: 'Accuracy Pro',         category: BadgeCategory.ACCURACY,    tier: BadgeTier.SILVER,  description: 'Achieve 90%+ average accuracy',       xp_reward: 100  },
    { name: 'Week Warrior',         category: BadgeCategory.CONSISTENCY, tier: BadgeTier.SILVER,  description: 'Maintain a 7-day streak',             xp_reward: 100  },
  ];
  for (const badge of badges) {
    await prisma.badge.upsert({
      where: { name: badge.name },
      update: { ...badge },
      create: badge
    });
  }

  return { sci6Id, hist10Id };
}

async function seedUsers(sci6Id: number, hist10Id: number) {
  logger.info("Seeding Schools and Users...");

  const school = await prisma.school.upsert({
    where: { keyword: "demo-school" },
    update: { name: "Demo Academy", is_active: true },
    create: { keyword: "demo-school", name: "Demo Academy", is_active: true },
  });

  // Link School to ClassSubjects
  await prisma.schoolClassSubject.upsert({
    where: { school_id_class_subject_id: { school_id: school.id, class_subject_id: sci6Id } },
    update: {},
    create: { school_id: school.id, class_subject_id: sci6Id }
  });

  await prisma.schoolClassSubject.upsert({
    where: { school_id_class_subject_id: { school_id: school.id, class_subject_id: hist10Id } },
    update: {},
    create: { school_id: school.id, class_subject_id: hist10Id }
  });

  const password = "demo123";
  const pw = await hashPassword(password);
  logger.info(`Generated hash for ${password}: ${pw.substring(0, 15)}...`);

  const usersRes: Record<string, any> = {};
  const userPresets = [
    { login: "superadmin", name: "Super Admin", role: Role.superadmin },
    { login: "teacher01", name: "Teacher Priya", role: Role.teacher },
    { login: "student01", name: "Student Rohan", role: Role.student },
  ];

  for (const u of userPresets) {
    usersRes[u.login] = await prisma.user.upsert({
      where: { school_id_login_id: { school_id: school.id, login_id: u.login } },
      update: { password_hash: pw },
      create: {
        school_id: school.id,
        login_id: u.login,
        name: u.name,
        role: u.role,
        password_hash: pw,
        must_change_password: false
      }
    });

    // User Preferences
    await prisma.userPreference.upsert({
      where: { userId: usersRes[u.login].id },
      update: {},
      create: { userId: usersRes[u.login].id, fontSize: 16, lineHeight: 1.5 }
    });
  }

  // Enroll student
  await prisma.userClassSubject.upsert({
    where: { user_id_class_subject_id: { user_id: usersRes.student01.id, class_subject_id: sci6Id } },
    update: {},
    create: { user_id: usersRes.student01.id, class_subject_id: sci6Id }
  });

  await prisma.userClassSubject.upsert({
    where: { user_id_class_subject_id: { user_id: usersRes.student01.id, class_subject_id: hist10Id } },
    update: {},
    create: { user_id: usersRes.student01.id, class_subject_id: hist10Id }
  });

  return usersRes;
}

async function seedContent(sci6Id: number) {
  logger.info("Seeding Book Content (Science/6)...");

  const book = await prisma.book.upsert({
    where: { id: 1 },
    update: { class_subject_id: sci6Id, title: "Science Explorer" },
    create: { class_subject_id: sci6Id, title: "Science Explorer", order_no: 1 }
  });

  const chapter = await prisma.chapter.upsert({
    where: { book_id_order_no: { book_id: book.id, order_no: 1 } },
    update: { title: "Components of Food" },
    create: { book_id: book.id, title: "Components of Food", order_no: 1 }
  });

  const topics: any[] = [];
  const topicTitles = ["Nutrients in Food", "Balanced Diet", "Deficiency Diseases", "Food Preservation"];
  for (let i = 0; i < topicTitles.length; i++) {
    const t = await prisma.topic.upsert({
      where: { chapter_id_order_no: { chapter_id: chapter.id, order_no: i + 1 } },
      update: { title: topicTitles[i] },
      create: { chapter_id: chapter.id, title: topicTitles[i], order_no: i + 1, hasQuiz: true }
    });
    topics.push(t);
  }

  const page = await prisma.page.upsert({
    where: { topic_id_page_order: { topic_id: topics[0].id, page_order: 1 } },
    update: { is_published: true, content_text: "Nutrients are chemical substances in food." },
    create: {
      topic_id: topics[0].id,
      page_order: 1,
      is_published: true,
      content_json: tiptapDoc("Nutrients are chemical substances in food."),
      content_text: "Nutrients are chemical substances in food.",
      content_html: "<p>Nutrients are chemical substances in food.</p>"
    }
  });

  // Page History
  await prisma.pageHistory.upsert({
    where: { page_id_version_number: { page_id: page.id, version_number: 1 } },
    update: {},
    create: {
      page_id: page.id,
      version_number: 1,
      content_text: "Initial version",
      created_by: 1 // assuming some admin id, or just use a valid one
    }
  });

  // Flashcards
  const flashcard = await prisma.flashcard.create({
    data: {
      topic_id: topics[0].id,
      scope: FlashcardScope.global,
      question: tiptapDoc("What are macronutrients?"),
      answer: tiptapDoc("Nutrients needed in large amounts like Proteins."),
    }
  });

  // MCQ
  await ensureMcq(topics[0].id, "Which of these is a macronutrient?", [
    { text: "Protein", correct: true },
    { text: "Vitamin A", correct: false }
  ]);

  return { topics, page };
}

async function seedHistoryContent(hist10Id: number, studentId: number) {
  logger.info("Seeding History Content (SSC/10)...");

  const histBook = await prisma.book.upsert({
    where: { id: 2 },
    update: { class_subject_id: hist10Id, title: "Modern Indian History" },
    create: { class_subject_id: hist10Id, title: "Modern Indian History", order_no: 1 }
  });

  const histChapter = await prisma.chapter.upsert({
    where: { book_id_order_no: { book_id: histBook.id, order_no: 1 } },
    update: { title: "Empire Of Harsha" },
    create: { book_id: histBook.id, title: "Empire Of Harsha", order_no: 1 }
  });

  const histTopic = await prisma.topic.upsert({
    where: { chapter_id_order_no: { chapter_id: histChapter.id, order_no: 1 } },
    update: { title: "Administration of Harsha" },
    create: { chapter_id: histChapter.id, title: "Administration of Harsha", order_no: 1 }
  });

  await prisma.studentRevisionNote.upsert({
    where: { student_id_topic_id: { student_id: studentId, topic_id: histTopic.id } },
    update: { content_text: "Harsha's administration was decentralized." },
    create: {
      student_id: studentId,
      topic_id: histTopic.id,
      content_json: tiptapDoc("Harsha's administration was decentralized."),
      content_text: "Harsha's administration was decentralized."
    }
  });

  return { histTopic };
}

async function seedStudentActivity(student: any, topics: any[], sci6Id: number, page: any) {
  logger.info("Seeding Student Progress and Calendar...");

  // Calendar Revisions (4 different states)
  const calendarStates = [
    { topicIdx: 0, last: -2, next: 5, counter: 1, postponed: 0 }, // Not postponed
    { topicIdx: 1, last: -3, next: 0, counter: 1, postponed: 1 }, // Postponed once
    { topicIdx: 2, last: -10, next: -2, counter: 2, postponed: 2 }, // Postponed twice
    { topicIdx: 3, last: -1, next: 3, counter: 1, postponed: 3 }, // Max reached
  ];

  for (const s of calendarStates) {
    const topic = topics[s.topicIdx];
    const lastRevAt = calendarDate(s.last);
    const nextRevAt = calendarDate(s.next);

    await prisma.studentTopicRevision.upsert({
      where: {
        student_id_topic_id: {
          student_id: student.id,
          topic_id: topic.id
        }
      },
      update: {
        last_revision_at: lastRevAt,
        next_revision_at: nextRevAt,
        revision_counter: s.counter,
        postponed_counter: s.postponed
      },
      create: {
        student_id: student.id,
        topic_id: topic.id,
        last_revision_at: lastRevAt,
        next_revision_at: nextRevAt,
        revision_counter: s.counter,
        postponed_counter: s.postponed,
        current_interval_in_days: 7
      }
    });
  }

  // Gamification State
  await prisma.studentGamificationState.upsert({
    where: { student_id: student.id },
    update: { total_xp: 450, current_streak: 5 },
    create: { student_id: student.id, total_xp: 450, current_streak: 5, last_active_date: new Date() }
  });

  // Daily Activity
  await prisma.studentDailyActivity.upsert({
    where: { student_id_activity_date: { student_id: student.id, activity_date: calendarDate(0) } },
    update: { xp_earned: 30 },
    create: { student_id: student.id, activity_date: calendarDate(0), xp_earned: 30 }
  });

  // Progress
  await prisma.studentTopicProgress.upsert({
    where: { student_id_topic_id: { student_id: student.id, topic_id: topics[0].id } },
    update: { topic_xp: 50, class_subject_id: sci6Id },
    create: { student_id: student.id, topic_id: topics[0].id, topic_xp: 50, class_subject_id: sci6Id }
  });

  await prisma.studentPageProgress.upsert({
    where: { student_id_page_id: { student_id: student.id, page_id: page.id } },
    update: { is_completed: true },
    create: { student_id: student.id, page_id: page.id, is_completed: true, class_subject_id: sci6Id }
  });

  // Cleanup previous ephemeral interactions to avoid duplicates/conflicts
  await prisma.studentXpLog.deleteMany({ where: { student_id: student.id } });
  await prisma.pageHighlight.deleteMany({ where: { student_id: student.id } });
  await prisma.pageComment.deleteMany({ where: { student_id: student.id } });
  await prisma.chatConversation.deleteMany({ where: { userId: student.id } });

  // XP Logs
  await prisma.studentXpLog.create({
    data: { student_id: student.id, activity_type: "LOGIN", xp_points: 3, class_subject_id: sci6Id }
  });

  // Interactions
  await prisma.pageHighlight.create({
    data: { page_id: page.id, student_id: student.id, from_pos: 0, to_pos: 8, color: "yellow" }
  });

  await prisma.pageComment.create({
    data: { page_id: page.id, student_id: student.id, from_pos: 10, to_pos: 20, content: "Interesting nutrient!" }
  });

  // Feedback
  await prisma.topicFeedback.upsert({
    where: {
      user_id_topic_id_curr_version: {
        user_id: student.id,
        topic_id: topics[0].id,
        curr_version: 1
      }
    },
    update: { reaction: ReactionType.LIKE, comment: "Crystal clear explanation!" },
    create: {
      topic_id: topics[0].id,
      user_id: student.id,
      reaction: ReactionType.LIKE,
      comment: "Crystal clear explanation!"
    }
  });

  // Chat History
  await prisma.chatConversation.create({
    data: {
      userId: student.id,
      title: "Science Doubts",
      content: [{ role: "user", text: "Explain macronutrients vs micronutrients." }]
    }
  });

  await prisma.userChatLimit.upsert({
    where: { userId: student.id },
    update: { daily_free_query_limit: 15 },
    create: { userId: student.id, daily_free_query_limit: 15 }
  });

  // Flashcard State
  const flashcard = await prisma.flashcard.findFirst({ where: { topic_id: topics[0].id } });
  if (flashcard) {
    await prisma.studentFlashcardState.upsert({
      where: { student_id_flashcard_id: { student_id: student.id, flashcard_id: flashcard.id } },
      update: {},
      create: {
        student_id: student.id,
        flashcard_id: flashcard.id,
        repetition: 1,
        lapses: 0,
        last_quality: ReviewQuality.good,
        next_review_at: calendarDate(1),
        created_at: new Date()
      }
    });
  }
}

async function seedBadges(studentId: number) {
  logger.info("Seeding Student Badges...");
  const firstStepBadge = await prisma.badge.findUnique({ where: { name: "First Step" } });
  if (firstStepBadge) {
    const existing = await prisma.studentBadge.findFirst({
      where: {
        student_id: studentId,
        badge_id: firstStepBadge.id
      }
    });

    if (!existing) {
      await prisma.studentBadge.create({
        data: {
          student_id: studentId,
          badge_id: firstStepBadge.id
        }
      });
    }
  }
}

async function main() {
  logger.info("--- Comprehensive Seed Started ---");

  const { sci6Id, hist10Id } = await seedCoreData();
  const users = await seedUsers(sci6Id, hist10Id);
  const { topics, page } = await seedContent(sci6Id);
  const { histTopic } = await seedHistoryContent(hist10Id, users.student01.id);
  
  await seedStudentActivity(users.student01, topics, sci6Id, page);
  await seedBadges(users.student01.id);
  await seedAvatars(prisma);

  // Rollup Class XP (Derived table)
  try {
    const { rollupClassSubjectXpFromTopicProgress } = await import("../lib/gamification/rollupClassSubjectXp");
    await rollupClassSubjectXpFromTopicProgress();
  } catch (e) {
    logger.warn("Rollup failed or skiped - library error maybe?");
  }

  logger.info("--- Seeding Completed Successfully ---");
  logger.info("Credentials for testing:");
  logger.info("  School: demo-school");
  logger.info("  Login:  student01");
  logger.info("  Pass:   demo123");
}

main()
  .catch((e) => {
    logger.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
