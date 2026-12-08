import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { env } from "../config/env.js";

export const securityHeaders = helmet();

export const corsForFrontend = cors({ origin: env.FRONTEND_URL, credentials: true });

export const authRateLimit = rateLimit({
  windowMs: 60_000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
});
