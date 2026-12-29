import { prisma } from "../lib/prisma.js";

try {
  const [row] = await prisma.$queryRaw<{ db: string; version: string }[]>`
    SELECT current_database() AS db, version() AS version`;
  console.log(`✅ PostgreSQL ulandi: ${row.db}`);
  console.log(`   ${row.version}`);
} catch (err) {
  console.error("❌ Ulanib bo'lmadi:", err instanceof Error ? err.message : err);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
