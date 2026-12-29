import type { NextFunction, Request, Response } from "express";
import { resolveLang, type Lang } from "../i18n/lang.js";

declare module "express-serve-static-core" {
  interface Request {
    lang: Lang;
  }
}

export function language(req: Request, res: Response, next: NextFunction) {
  req.lang = resolveLang(req.query.lang, req.headers["accept-language"]);
  res.setHeader("Content-Language", req.lang);
  res.vary("Accept-Language");
  next();
}
