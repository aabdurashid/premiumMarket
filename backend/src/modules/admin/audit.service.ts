import type { Request } from "express";
import { prisma } from "../../lib/prisma.js";
import type { Prisma } from "../../generated/prisma/client.js";

/** Administrator amallarini qayd qilish (TZ 19-bo'lim) */
export async function writeAuditLog(
  req: Request,
  action: string,
  entityType: string,
  entityId: string | null,
  details?: Prisma.InputJsonValue,
) {
  await prisma.adminAuditLog.create({
    data: {
      adminId: req.user?.id ?? null,
      action,
      entityType,
      entityId,
      details,
      ipAddress: req.ip?.slice(0, 64),
    },
  });
}
