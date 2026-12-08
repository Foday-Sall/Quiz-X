import { Router } from "express";
import { eq } from "drizzle-orm";
import multer from "multer";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { pool } from "../db/client.js";
import { requireAuth } from "../middleware/session.js";
import { sendError } from "../lib/errors.js";
import { env } from "../config/env.js";

export const profileRouter = Router();
profileRouter.use("/profile", requireAuth);

const PHOTO_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const MAX_BYTES = 2 * 1024 * 1024;
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_BYTES } });

const avatarDir = path.resolve("uploads/avatars");
const avatarUrl = (file: string) => `${env.APP_URL}/uploads/avatars/${file}`;

async function setImage(userId: string, image: string | null) {
  // Better Auth owns the "user" table, so we update the one column we need.
  const { rows } = await pool.query<{ id: string; name: string; email: string; image: string | null }>(
    'UPDATE "user" SET image = $1, "updatedAt" = now() WHERE id = $2 RETURNING id, name, email, image',
    [image, userId],
  );
  return rows[0];
}

const toUser = (u: { id: string; name: string; email: string; image: string | null }) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  avatarUrl: u.image,
});

async function removeOldFiles(userId: string) {
  for (const ext of Object.values(PHOTO_TYPES)) {
    await rm(path.join(avatarDir, `${userId}.${ext}`), { force: true });
  }
}

profileRouter.post("/profile/avatar", upload.single("avatar"), async (req, res) => {
  const file = req.file;
  if (!file) return sendError(res, 422, "Choose a photo to upload.");
  const ext = PHOTO_TYPES[file.mimetype];
  if (!ext) return sendError(res, 422, "Choose a JPG, PNG or WebP photo.");

  await mkdir(avatarDir, { recursive: true });
  await removeOldFiles(req.user!.id);
  const name = `${req.user!.id}.${ext}`;
  await writeFile(path.join(avatarDir, name), file.buffer);

  const row = await setImage(req.user!.id, avatarUrl(name));
  res.json({ user: toUser(row) });
});

profileRouter.delete("/profile/avatar", async (req, res) => {
  await removeOldFiles(req.user!.id);
  const row = await setImage(req.user!.id, null);
  res.json({ user: toUser(row) });
});
