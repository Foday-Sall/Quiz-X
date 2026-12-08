import { Router } from "express";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db/client.js";
import { userProgress } from "../db/schema.js";
import { requireAuth } from "../middleware/session.js";
import { sendError } from "../lib/errors.js";

export const progressRouter = Router();
progressRouter.use("/progress", requireAuth);

const empty = {
  hearts: 5,
  heartsRefillFrom: null,
  xp: 0,
  streak: 0,
  lastPlayed: null,
  examSystem: null,
  completed: {},
};

progressRouter.get("/progress", async (req, res) => {
  const [row] = await db.select().from(userProgress).where(eq(userProgress.userId, req.user!.id));
  if (!row) return res.json(empty);
  res.json({
    hearts: row.hearts,
    heartsRefillFrom: row.heartsRefillFrom,
    xp: row.xp,
    streak: row.streak,
    lastPlayed: row.lastPlayed,
    examSystem: row.examSystem,
    completed: row.completed,
  });
});

const progressBody = z.object({
  hearts: z.number().int().min(0).max(5),
  heartsRefillFrom: z.number().int().nonnegative().nullable(),
  xp: z.number().int().nonnegative(),
  streak: z.number().int().nonnegative(),
  lastPlayed: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
  examSystem: z.string().max(20).nullable(),
  completed: z.record(z.string(), z.number().min(0).max(100)),
});

progressRouter.put("/progress", async (req, res) => {
  const parsed = progressBody.safeParse(req.body);
  if (!parsed.success) return sendError(res, 422, parsed.error.issues[0].message);
  const data = parsed.data;
  const values = { ...data, updatedAt: new Date() };
  await db
    .insert(userProgress)
    .values({ userId: req.user!.id, ...values })
    .onConflictDoUpdate({ target: userProgress.userId, set: values });
  res.json({ ok: true });
});
