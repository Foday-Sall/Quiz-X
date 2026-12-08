import { bigint, index, integer, jsonb, pgTable, text, timestamp, uuid, varchar } from "drizzle-orm/pg-core";

// Better Auth owns the "user", "session", "account" and "verification" tables.
// The tables below are the app's own data, keyed to the Better Auth user id.

export const userProgress = pgTable("user_progress", {
  userId: text("user_id").primaryKey(),
  hearts: integer("hearts").notNull().default(5),
  heartsRefillFrom: bigint("hearts_refill_from", { mode: "number" }),
  xp: integer("xp").notNull().default(0),
  streak: integer("streak").notNull().default(0),
  lastPlayed: varchar("last_played", { length: 10 }),
  examSystem: varchar("exam_system", { length: 20 }),
  completed: jsonb("completed").$type<Record<string, number>>().notNull().default({}),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const attempts = pgTable(
  "attempts",
  {
    id: uuid("id").primaryKey(),
    userId: text("user_id").notNull(),
    subject: varchar("subject", { length: 50 }).notNull(),
    topicId: varchar("topic_id", { length: 100 }),
    title: text("title").notNull(),
    mode: varchar("mode", { length: 20 }).notNull(),
    score: integer("score").notNull(),
    totalQuestions: integer("total_questions").notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }).notNull(),
  },
  (t) => [index("attempts_user_completed_idx").on(t.userId, t.completedAt)],
);

export const papers = pgTable(
  "papers",
  {
    id: integer("id").primaryKey(),
    subject: varchar("subject", { length: 50 }).notNull(),
    year: integer("year").notNull(),
    title: text("title").notNull(),
  },
  (t) => [index("papers_subject_year_idx").on(t.subject, t.year)],
);

export const paperQuestions = pgTable(
  "paper_questions",
  {
    id: integer("id").primaryKey(),
    paperId: integer("paper_id").notNull().references(() => papers.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    number: integer("number"),
    section: varchar("section", { length: 50 }).notNull().default(""),
    instruction: text("instruction").notNull().default(""),
    question: text("question").notNull(),
    options: jsonb("options").$type<string[]>().notNull(),
    answer: integer("answer").notNull(),
    explanation: text("explanation").notNull().default(""),
    passage: jsonb("passage").$type<{ id: number; section: string; text: string }>(),
    image: text("image"),
  },
  (t) => [index("paper_questions_paper_idx").on(t.paperId, t.position)],
);

// One-time codes for sign-up, checked by /api/auth/register.
export const signupCodes = pgTable(
  "signup_codes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull(),
    codeHash: text("code_hash").notNull(),
    attempts: integer("attempts").notNull().default(0),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    usedAt: timestamp("used_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("signup_codes_email_idx").on(t.email)],
);
