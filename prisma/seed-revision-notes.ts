/**
 * Revision PDF Test Data Seeder
 *
 * Seeds a "History" subject with two books, multiple chapters, published pages
 * (with real TipTap JSON), and pending StudentTopicRevision entries so the PDF
 * export shows real data.
 *
 * Run with:
 *   npx tsx prisma/seed-revision-pdf.ts
 *
 * Prerequisites:
 *   - The main seed (`prisma/seed.ts`) must have been run first so that
 *     School (keyword: "demo-school"), Board ("SSC"), Class 10, and
 *     Student (id: 3) already exist.
 */

import "dotenv/config"; // loads .env so DATABASE_URL is available via tsx
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { logger } from "@/lib/logger";

const prisma = new PrismaClient({
  adapter: new PrismaPg({
    connectionString: process.env.DATABASE_URL!,
  }),
});

// ── TipTap JSON helper ────────────────────────────────────────────────────────
function tiptapDoc(...paragraphs: string[]) {
  return {
    type: "doc",
    content: paragraphs.map((text) => ({
      type: "paragraph",
      content: [{ type: "text", text }],
    })),
  };
}

// ── Seed data ─────────────────────────────────────────────────────────────────
const BOOKS = [
  {
    title: "Modern Indian History",
    chapters: [
      {
        title: "Empire Of Harsha",
        topics: [
          {
            title: "First Expedition Against Sasanka",
            notes: [
              "Harsha ascended the throne in 606 CE after the death of his brother Rajyavardhana.",
              "His first major military campaign was against Sasanka, the king of Gauda (Bengal), who had treacherously murdered Rajyavardhana.",
              "Although Harsha could not immediately defeat Sasanka, he gradually extended his power across North India.",
            ],
          },
          {
            title: "Administration of Harsha",
            notes: [
              "Harsha maintained a highly decentralized administrative system with a council of ministers.",
              "The empire was divided into provinces (Bhuktis), districts (Vishayas), and villages (Gramas).",
              "Revenue was collected in kind — one-sixth of produce went to the king, one-sixth to officials, and the rest to temples and charities.",
            ],
          },
          {
            title: "Economic Policies of Harsha",
            notes: [
              "Trade and agriculture were the backbone of Harsha's economy.",
              "He established a network of rest houses and hospitals along major trade routes.",
              "Xuanzang (Hiuen Tsang), the Chinese traveler, noted that the people were prosperous and crime was rare during Harsha's reign.",
            ],
          },
        ]
      }
    ]
  },
  {
    title: "Ancient Indian History",
    chapters: [
      {
        title: "Introduction to Ancient India",
        topics: [
          {
            title: "Gupta Dynasty – Golden Age",
            notes: [
              "The Gupta period (320–550 CE) is often called the Golden Age of India due to remarkable achievements in art, literature, and science.",
              "Chandragupta I founded the dynasty; Samudragupta expanded it through military conquests documented in the Allahabad Pillar inscription.",
              "Chandragupta II (Vikramaditya) patronized the Navaratnas — nine gems — including the poet Kalidasa.",
            ],
          },
          {
            title: "Mauryan Empire – Rise and Fall",
            notes: [
              "Chandragupta Maurya founded the Mauryan Empire around 322 BCE with the guidance of Chanakya (Kautilya).",
              "Ashoka the Great (268–232 BCE) transformed the empire through his adoption of Buddhism following the Kalinga War.",
              "The Mauryan Empire declined after Ashoka's death due to weak successors and administrative breakdown.",
            ],
          },
        ]
      }
    ]
  }
];

async function main() {
  logger.info("🌱 Seeding revision PDF test data…");

  // ── 1. Find the school ─────────────────────────────────────────────────────
  const school = await prisma.school.findUnique({
    where: { keyword: "demo-school" },
  });
  if (!school) {
    throw new Error(
      '❌ School with keyword "lf" not found. Make sure the school exists in the database.'
    );
  }

  // ── 2. Find student id 5 ────────────────────────────────────────────────────
  const student = await prisma.user.findUnique({
    where: { id: 3 }, // make sure this student exists in the database
  });
  if (!student) {
    throw new Error(
      `❌ Student (id: 3, school_id: ${school.id}) not found. Check that this user exists.`
    );
  }

  // ── 3. Ensure Board (SSC) exists ────────────────────────────────────────────
  const board = await prisma.board.upsert({
    where: { name: "SSC" },
    update: {},
    create: { name: "SSC" },
  });

  // ── 4. Ensure Class 10 exists ───────────────────────────────────────────────
  let class10 = await prisma.class.findFirst({
    where: { id: 10 },
  });
  if (!class10) {
    class10 = await prisma.class.upsert({
      where: { id: 10 },
      update: {},
      create: { id: 10, name: "Class 10" },
    });
  }

  // ── 5. Ensure History Subject exists ────────────────────────────────────────
  // Upsert by id so we don't create duplicates (there's no unique on name alone)
  let historySubject = await prisma.subject.findFirst({
    where: { name: "History", board_id: board.id },
  });
  if (!historySubject) {
    historySubject = await prisma.subject.create({
      data: { name: "History", board_id: board.id },
    });
  }

  // ── 6. Ensure ClassSubject (Class 10 × History) ─────────────────────────────
  const classSubject = await prisma.classSubject.upsert({
    where: {
      class_id_subject_id: {
        class_id: class10.id,
        subject_id: historySubject.id,
      },
    },
    update: {},
    create: { class_id: class10.id, subject_id: historySubject.id },
  });

  // ── 7. Link School → ClassSubject ───────────────────────────────────────────
  await prisma.schoolClassSubject.upsert({
    where: {
      school_id_class_subject_id: {
        school_id: school.id,
        class_subject_id: classSubject.id,
      },
    },
    update: {},
    create: { school_id: school.id, class_subject_id: classSubject.id },
  });

  // ── 8. Link Student → ClassSubject ──────────────────────────────────────────
  await prisma.userClassSubject.upsert({
    where: {
      user_id_class_subject_id: {
        user_id: student.id,
        class_subject_id: classSubject.id,
      },
    },
    update: {},
    create: {
      user_id: student.id,
      class_subject_id: classSubject.id,
    },
  });

  for (const [bookIndex, bookData] of BOOKS.entries()) {
    logger.info(`  📘 Creating book: ${bookData.title}`);

    // Create book (not using upsert because title isn't unique in the schema)
    const book = await prisma.book.upsert({
      where: {
        class_subject_id_title: {
          class_subject_id: classSubject.id,
          title: bookData.title
        }
      },
      update: {
        order_no: bookIndex + 1
      },
      create: {
        class_subject_id: classSubject.id,
        title: bookData.title,
        order_no: bookIndex + 1
      }
    });

    for (const [chapterIndex, chapterData] of bookData.chapters.entries()) {
      logger.info(`    📑 Creating chapter: ${chapterData.title}`);

      // Create chapter
      const chapter = await prisma.chapter.upsert({
        where: {
          book_id_order_no: {
            book_id: book.id,
            order_no: chapterIndex + 1
          }
        },
        update: {
          title: chapterData.title
        },
        create: {
          book_id: book.id,
          title: chapterData.title,
          order_no: chapterIndex + 1
        }
      });

      for (const [topicIndex, topicData] of chapterData.topics.entries()) {
        logger.info(`      📄 Creating topic: ${topicData.title}`);

        // Create topic
        const topic = await prisma.topic.upsert({
          where: {
            chapter_id_order_no: {
              chapter_id: chapter.id,
              order_no: topicIndex + 1
            }
          },
          update: {
            title: topicData.title
          },
          create: {
            chapter_id: chapter.id,
            title: topicData.title,
            order_no: topicIndex + 1
          }
        });

        // Upsert into StudentRevisionNote — this is the table the PDF reads from.
        // Composite PK: (student_id, topic_id) — safe to upsert.
        await prisma.studentRevisionNote.upsert({
          where: {
            student_id_topic_id: {
              student_id: student.id,
              topic_id: topic.id,
            },
          },
          update: {
            content_json: tiptapDoc(...topicData.notes),
            content_text: topicData.notes.join("\n"),
          },
          create: {
            student_id: student.id,
            topic_id: topic.id,
            content_json: tiptapDoc(...topicData.notes),
            content_text: topicData.notes.join("\n"),
          },
        });
      }
    }
  }

  logger.info("\n✅ Revision PDF test data seeded successfully!");
  logger.info(
    `   Student: ${student.name} (id: ${student.id}, school_id: ${school.id})`
  );
  logger.info(`   Books: ${BOOKS.length}`);
  logger.info(
    `   Chapters: ${BOOKS.reduce((s, b) => s + b.chapters.length, 0)}`
  );
  logger.info(
    `   Topics:   ${BOOKS.reduce(
      (s, b) => s + b.chapters.reduce((ss, c) => ss + c.topics.length, 0),
      0
    )}`
  );
  logger.info("\n👉 Log in as the demo student and export the PDF to test.");
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
