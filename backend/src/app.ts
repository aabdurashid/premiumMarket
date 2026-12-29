import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { env } from "./config/env.js";
import { healthRouter } from "./modules/health/health.routes.js";
import { authRouter } from "./modules/auth/auth.routes.js";
import { adminRouter } from "./modules/admin/admin.routes.js";
import { botInternalRouter } from "./modules/internal/bot.routes.js";
import { categoriesRouter, productsRouter } from "./modules/catalog/catalog.routes.js";
import { usersRouter } from "./modules/users/users.routes.js";
import { ordersRouter } from "./modules/orders/orders.routes.js";
import { authenticate } from "./middleware/auth.js";
import { originCheck } from "./middleware/originCheck.js";
import { language } from "./middleware/language.js";
import { notFound } from "./middleware/notFound.js";
import { errorHandler } from "./middleware/errorHandler.js";

export const app = express();

app.disable("x-powered-by");
// Nginx ortida ishlaganda haqiqiy IP manzilni olish uchun
if (env.isProduction) app.set("trust proxy", 1);
// BigInt (Telegram ID) JSON'da string bo'lib chiqadi
app.set("json replacer", (_key: string, value: unknown) =>
  typeof value === "bigint" ? value.toString() : value,
);

app.use(helmet());
app.use(cors({ origin: env.CORS_ORIGINS, credentials: true }));
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

app.get("/", (_req, res) => {
  res.json({ message: "PremiumMarket API is running" });
});
app.use(healthRouter);

const api = express.Router();
api.use(originCheck);
api.use(authenticate);
api.use(language);
api.use("/auth", authRouter);
api.use("/categories", categoriesRouter);
api.use("/products", productsRouter);
api.use("/users", usersRouter);
api.use("/orders", ordersRouter);
api.use("/admin", adminRouter);
api.use("/internal/bot", botInternalRouter);

app.use("/api/v1", api);

app.use(notFound);
app.use(errorHandler);
