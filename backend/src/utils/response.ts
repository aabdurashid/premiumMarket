import type { Response } from "express";

/** Yagona muvaffaqiyatli javob formati: { success: true, data, meta? } */
export function ok<T>(res: Response, data: T, status = 200, meta?: Record<string, unknown>) {
  res.status(status).json({ success: true, data, ...(meta ? { meta } : {}) });
}
