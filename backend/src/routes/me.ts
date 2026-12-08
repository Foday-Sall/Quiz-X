import { Router } from "express";
import { requireAuth } from "../middleware/session.js";

export const meRouter = Router();

meRouter.get("/me", requireAuth, (req, res) => {
  const u = req.user!;
  res.json({ user: { id: u.id, name: u.name, email: u.email, avatarUrl: u.image } });
});
