import "dotenv/config";
import { z } from "zod";

const schema = z.object({
  PORT: z.coerce.number().default(8080),
  APP_URL: z.string().url().default("http://localhost:8080"),
  FRONTEND_URL: z.string().url().default("http://localhost:5173"),
  BETTER_AUTH_SECRET: z.string().min(32, "Set BETTER_AUTH_SECRET to 32+ random characters"),
  DATABASE_PATH: z.string().default("./data/auth.db"),
});

export const env = schema.parse(process.env);
