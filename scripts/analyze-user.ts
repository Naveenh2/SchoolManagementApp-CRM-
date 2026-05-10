import { analyzeUserAIUtilization } from "../lib/ai/utilization";
import { prisma } from "../lib/prisma";

// node --env-file=.env --import tsx scripts/analyze-user.ts 6

async function main() {
  const identifier = process.argv[2];
  if (!identifier) {
    console.error("Usage: npx tsx scripts/analyze-user.ts <user_id_or_email>");
    process.exit(1);
  }
  let user;
  if (!isNaN(Number(identifier))) {
    // Search by ID
    user = await prisma.user.findUnique({
      where: { id: Number(identifier) },
    });
  }
  if (!user) {
    // Try search by email
    user = await prisma.user.findFirst({
      where: { email: identifier },
    });
  }
  if (!user) {
    // Try search by login_id
    user = await prisma.user.findFirst({
      where: { login_id: identifier },
    });
  }
  if (!user) {
    console.error(`User not found: ${identifier}`);
    process.exit(1);
  }
  console.log(`Analyzing AI Utilization for User: ${user.name} (${user.email}, ID: ${user.id})...\n`);
  const analysis = await analyzeUserAIUtilization(user.id);
  console.log(JSON.stringify(analysis, null, 2));
}
main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
 
 