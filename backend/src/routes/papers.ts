import { Router } from "express";
import { and, asc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db/client.js";
import { paperQuestions, papers } from "../db/schema.js";
import { sendError } from "../lib/errors.js";

export const papersRouter = Router();

const subjectQuery = z.object({ subject: z.string().min(1).max(50) });
const paperQuery = subjectQuery.extend({ paper: z.coerce.number().int().positive() });

/** Past papers listed by year, for one subject. */
papersRouter.get("/papers/paper-list", async (req, res) => {
  const parsed = subjectQuery.safeParse(req.query);
  if (!parsed.success) return sendError(res, 422, "Choose a subject.");
  const rows = await db
    .select({
      id: papers.id,
      year: papers.year,
      title: papers.title,
      questions: paperQuestions.id,
    })
    .from(papers)
    .leftJoin(paperQuestions, eq(paperQuestions.paperId, papers.id))
    .where(eq(papers.subject, parsed.data.subject))
    .orderBy(asc(papers.year), asc(papers.id));

  // Count questions per paper.
  const counts = new Map<number, { id: number; year: number; title: string; questions: number }>();
  for (const r of rows) {
    const entry = counts.get(r.id) ?? { id: r.id, year: r.year, title: r.title, questions: 0 };
    if (r.questions !== null) entry.questions += 1;
    counts.set(r.id, entry);
  }
  res.json([...counts.values()]);
});

/** Every question of one paper, in paper order. */
papersRouter.get("/papers/paper-questions", async (req, res) => {
  const parsed = paperQuery.safeParse(req.query);
  if (!parsed.success) return sendError(res, 422, "Choose a subject and a paper.");
  const rows = await db
    .select({
      id: paperQuestions.id,
      year: papers.year,
      number: paperQuestions.number,
      section: paperQuestions.section,
      instruction: paperQuestions.instruction,
      question: paperQuestions.question,
      options: paperQuestions.options,
      answer: paperQuestions.answer,
      explanation: paperQuestions.explanation,
      passage: paperQuestions.passage,
      image: paperQuestions.image,
    })
    .from(paperQuestions)
    .innerJoin(papers, eq(papers.id, paperQuestions.paperId))
    .where(and(eq(papers.subject, parsed.data.subject), eq(papers.id, parsed.data.paper)))
    .orderBy(asc(paperQuestions.position));
  res.json(rows);
});
