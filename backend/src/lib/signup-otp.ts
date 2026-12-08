import { createHash, randomInt } from "node:crypto";
import { and, desc, eq, isNull, gt, sql } from "drizzle-orm";
import { db } from "../db/client.js";
import { signupCodes } from "../db/schema.js";

const CODE_TTL_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;

const hash = (code: string) => createHash("sha256").update(code).digest("hex");

/** Makes a 6-digit code, stores only its hash, and returns the code to email. */
export async function createSignupCode(email: string): Promise<string> {
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  await db.insert(signupCodes).values({
    email,
    codeHash: hash(code),
    expiresAt: new Date(Date.now() + CODE_TTL_MS),
  });
  return code;
}

/** Checks the code and uses it up. Returns true only for a valid, unused, unexpired code. */
export async function consumeSignupCode(email: string, code: string): Promise<boolean> {
  const [row] = await db
    .select()
    .from(signupCodes)
    .where(and(eq(signupCodes.email, email), isNull(signupCodes.usedAt), gt(signupCodes.expiresAt, new Date())))
    .orderBy(desc(signupCodes.createdAt))
    .limit(1);
  if (!row || row.attempts >= MAX_ATTEMPTS) return false;

  if (row.codeHash !== hash(code)) {
    await db
      .update(signupCodes)
      .set({ attempts: sql`${signupCodes.attempts} + 1` })
      .where(eq(signupCodes.id, row.id));
    return false;
  }
  await db.update(signupCodes).set({ usedAt: new Date() }).where(eq(signupCodes.id, row.id));
  return true;
}
