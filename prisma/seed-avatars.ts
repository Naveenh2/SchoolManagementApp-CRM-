/**
 * Idempotent avatar seed.
 * Skips entirely if any Avatar rows already exist in the database.
 *
 * Run standalone:  npm run seed:avatars
 */
import { AvatarRarity, PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import "dotenv/config";

export async function seedAvatars(prisma: PrismaClient) {
  const existing = await prisma.avatar.count();
  if (existing > 0) {
    console.log(`[seed-avatars] ${existing} avatars already exist — skipping.`);
    return;
  }

  // ── COMMON ──────────────────────────────────────────────────────────────────
  const commonBoyFiles = [
    "Alexander.png", "Brian.png", "Jude.png", "Kai.png",
    "Leo.png", "Milo.png", "Sawyer.png", "Toby.png",
  ];
  const commonGirlFiles = [
    "Chase.png", "Jessica.png", "Luna.png", "Maria.png",
    "Maya.png", "Oliver.png", "Sarah.png", "Wyatt.png",
  ];

  const commonAvatars = [
    ...commonBoyFiles.map((file) => ({
      name: file.replace(".png", ""),
      imageUrl: `/avatars/common/boy/${file}`,
      priceXP: 100,
      rarity: AvatarRarity.COMMON,
    })),
    ...commonGirlFiles.map((file) => ({
      name: file.replace(".png", ""),
      imageUrl: `/avatars/common/girl/${file}`,
      priceXP: 100,
      rarity: AvatarRarity.COMMON,
    })),
  ];

  // ── RARE ─────────────────────────────────────────────────────────────────────
  const rareBoyFiles = [
    "Ace.png", "Cruz.png", "Finn.png", "Jax.png",
    "Kenzo.png", "Ryker.png", "Zion.png", "paji.png",
  ];
  const rareGirlFiles = [
    "Aisha.png", "Amira.png", "Freya.png", "Gia.png",
    "Lila.png", "Nova.png", "Willow.png", "Zoya.png",
  ];

  const rareAvatars = [
    ...rareBoyFiles.map((file) => ({
      name: file.replace(".png", ""),
      imageUrl: `/avatars/rare/boy/${file}`,
      priceXP: 500,
      rarity: AvatarRarity.RARE,
    })),
    ...rareGirlFiles.map((file) => ({
      name: file.replace(".png", ""),
      imageUrl: `/avatars/rare/girl/${file}`,
      priceXP: 500,
      rarity: AvatarRarity.RARE,
    })),
  ];

  // ── EPIC ─────────────────────────────────────────────────────────────────────
  const epicBoyFiles = [
    "Artist.png", "Astronaut.png", "Athlete.png", "Businessman.png", "Chef.png",
    "Doctor.png", "Farmer.png", "IPS.png", "Journalist.png", "Lawyer.png",
    "Leader.png", "Navy.png", "Scientist.png", "Software Engineer.png",
    "Teacher.png", "Photographer.png",
  ];
  const epicGirlFiles = [
    "Artist.png", "Astronaut.png", "Athlete.png", "Businesswoman.png", "Chef.png",
    "Doctor.png", "Farmer.png", "IPS.png", "Journalist.png", "Lawyer.png",
    "Leader.png", "Navy.png", "Scientist.png", "Software Engineer.png",
    "Teacher.png", "Photographer.png",
  ];

  const epicAvatars = [
    ...epicBoyFiles.map((file) => ({
      name: `Boy ${file.replace(".png", "")}`,
      imageUrl: `/avatars/epic/boy/${file}`,
      priceXP: 1000,
      rarity: AvatarRarity.EPIC,
    })),
    ...epicGirlFiles.map((file) => ({
      name: `Girl ${file.replace(".png", "")}`,
      imageUrl: `/avatars/epic/girl/${file}`,
      priceXP: 1000,
      rarity: AvatarRarity.EPIC,
    })),
  ];

  // ── LEGENDARY ────────────────────────────────────────────────────────────────
  const legendaryBoyFiles = [
    "Abdul Kalam.png", "Alluri Sitarama Raju.png", "B.R.Ambedkar.png", "Bhagat Singh.png",
    "Mahatma Gandhi.png", "Jawaharlal Nehru.png", "Subhas Chandra Bose.png", "Sardar Patel.png",
  ];
  const legendaryGirlFiles = [
    "Durgabai Deshmukh.png", "Indira Gandhi.png", "Rani Lakshmibai.png", "Mother Teresa.png",
    "Rani Rudrama Devi.png", "Aruna Asaf Ali.png", "Sarojini Naidu.png", "Savitribai Phule.png",
  ];

  const legendaryAvatars = [
    ...legendaryBoyFiles.map((file) => ({
      name: `Boy ${file.replace(".png", "")}`,
      imageUrl: `/avatars/legendary/boy/${file}`,
      priceXP: 2000,
      rarity: AvatarRarity.LEGENDARY,
    })),
    ...legendaryGirlFiles.map((file) => ({
      name: `Girl ${file.replace(".png", "")}`,
      imageUrl: `/avatars/legendary/girl/${file}`,
      priceXP: 2000,
      rarity: AvatarRarity.LEGENDARY,
    })),
  ];

  const allAvatars = [...commonAvatars, ...rareAvatars, ...epicAvatars, ...legendaryAvatars];

  for (const avatar of allAvatars) {
    await prisma.avatar.create({ data: avatar });
  }

  console.log(`[seed-avatars] Seeded ${allAvatars.length} avatars.`);
}

// ── Standalone runner (invoked via `npm run seed:avatars`) ───────────────────
if (process.argv[1]?.endsWith("seed-avatars.ts") || process.argv[1]?.endsWith("seed-avatars.js")) {
  const adapter = new PrismaPg({
    connectionString: process.env.DIRECT_URL ?? process.env.DATABASE_URL,
  });
  const prisma = new PrismaClient({ adapter } as any);

  seedAvatars(prisma)
    .catch((e) => { console.error(e); process.exit(1); })
    .finally(() => prisma.$disconnect());
}
