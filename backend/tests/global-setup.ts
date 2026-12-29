import { execSync } from "node:child_process";
import { testDatabaseUrl } from "./test-env.js";

/** Test bazasini yaratadi (yo'q bo'lsa) va migratsiyalarni qo'llaydi */
export default function setup() {
  execSync("npx prisma migrate deploy", {
    stdio: "pipe",
    env: { ...process.env, DATABASE_URL: testDatabaseUrl() },
  });
}
