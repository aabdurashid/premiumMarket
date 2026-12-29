import type { NextFunction, Request, Response } from "express";
import type { ZodType } from "zod";

type Part = "body" | "query" | "params";

/**
 * So'rov qismini Zod sxema bilan tekshiradi. Tekshirilgan qiymat res.locals.valid[part] ga yoziladi
 * (Express 5 da req.query faqat o'qish uchun).
 */
export function validate(schema: ZodType, part: Part = "body") {
  return (req: Request, res: Response, next: NextFunction) => {
    const parsed = schema.parse(req[part]);
    res.locals.valid = { ...(res.locals.valid ?? {}), [part]: parsed };
    next();
  };
}

export function valid<T>(res: Response, part: Part = "body"): T {
  return res.locals.valid[part] as T;
}
