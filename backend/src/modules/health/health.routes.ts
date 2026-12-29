import { Router } from "express";
import { prisma } from "../../lib/prisma.js";

export const healthRouter = Router();

// Ma'lumotlar bazasi bilan ulanishni tekshirish
healthRouter.get("/health/db", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ database: "connected" });
  } catch (err) {
    console.error("[db]", err instanceof Error ? err.message : err);
    res.status(503).json({ database: "disconnected" });
  }
});
