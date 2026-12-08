import { Router } from "express";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db/client.js";
import { attempts } from "../db/schema.js";
import { requireAuth } from "../middleware/session.js";
import { sendError } from "../lib/errors.js";

export const attemptsRouter = Router();
attemptsRouter.use("/attempts", requireAuth);

const MAX_RETURNED = 30;

attemptsRouter.get("/attempts", async (req, res) => {
  const rows = await db
    .select()
    .from(attempts)
    .where(eq(attempts.userId, req.user!.id))
    .orderBy(desc(attempts.completedAt))
    .limit(MAX_RETURNED);
  res.json(
    rows.map((r) => ({
      id: r.id,
      subject: r.subject,
      topicId: r.topicId ?? undefined,
      title: r.title,
      mode: r.mode,
      score: r.score,
      totalQuestions: r.totalQuestions,
      completedAt: r.completedAt.toISOString(),
    })),
  );
});

const attemptBody = z.object({
  id: z.string().uuid(),
  subject: z.string().min(1).max(50),
  topicId: z.string().max(100).nullable(),
  title: z.string().min(1).max(200),
  mode: z.enum(["topic", "past-paper", "practice"]),
  score: z.number().int().min(0),
  totalQuestions: z.number().int().min(0),
  completedAt: z.string().datetime(),
});

attemptsRouter.post("/attempts", async (req, res) => {
  const parsed = attemptBody.safeParse(req.body);
  if (!parsed.success) return sendError(res, 422, parsed.error.issues[0].message);
  const a = parsed.data;
  // Saving the same attempt twice (a retry) is harmless.
  await db
    .insert(attempts)
    .values({
      id: a.id,
      userId: req.user!.id,
      subject: a.subject,
      topicId: a.topicId,
      title: a.title,
      mode: a.mode,
      score: a.score,
      totalQuestions: a.totalQuestions,
      completedAt: new Date(a.completedAt),
    })
    .onConflictDoNothing({ target: attempts.id });
  res.status(201).json({ ok: true });
});
