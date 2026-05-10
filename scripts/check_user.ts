import "dotenv/config";
import { prisma } from "../lib/prisma";
import { logger } from "@/lib/logger";
async function main() {
    const users = await prisma.user.findMany({
        where: { school: { keyword: "demo-school" } },
        include: { school: true }
    });
     
    logger.info("Users in demo-school:");
     
    logger.info(users.map(u => ({ id: u.id, login_id: u.login_id, role: u.role, school: u.school.keyword, active: u.is_active })));
}
 
main().catch(console.error).finally(() => prisma.$disconnect());
