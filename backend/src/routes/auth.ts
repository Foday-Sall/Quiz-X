import express from "express";
import { Router } from "express";
import { fromNodeHeaders } from "better-auth/node";
import { z } from "zod";
import { auth } from "../lib/auth.js";
import { sendAuthError, sendError } from "../lib/errors.js";
import { sendMail } from "../lib/mail.js";
import { consumeSignupCode, createSignupCode } from "../lib/signup-otp.js";

// Routes the React app calls. Better Auth does the work underneath.
export const authRouter = Router();

// Parses JSON only on our own routes, so Better Auth can still read the raw body for its routes.
const json = express.json();

const email = z.string().trim().toLowerCase().email("Enter a valid email address.");

const toUser = (u: { id: string; name: string; email: string; image?: string | null }) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  avatarUrl: u.image ?? null,
});

authRouter.post("/login", json, async (req, res) => {
  const parsed = z.object({ email, password: z.string().min(1, "Enter your password.") }).safeParse(req.body);
  if (!parsed.success) return sendError(res, 422, parsed.error.issues[0].message);
  try {
    const out = await auth.api.signInEmail({ body: parsed.data });
    res.json({ user: toUser(out.user), token: out.token });
  } catch (error) {
    sendAuthError(res, error, "The email or password is incorrect.");
  }
});

authRouter.post("/otp/send", json, async (req, res) => {
  const parsed = z.object({ email }).safeParse(req.body);
  if (!parsed.success) return sendError(res, 422, parsed.error.issues[0].message);
  try {
    const code = await createSignupCode(parsed.data.email);
    await sendMail(parsed.data.email, "Your Quiz X code", `Your sign-up code is ${code}. It expires in 10 minutes.`);
    res.json({ message: "A code was sent to your email." });
  } catch (error) {
    sendAuthError(res, error);
  }
});

authRouter.post("/register", json, async (req, res) => {
  const parsed = z
    .object({
      name: z.string().trim().min(2, "Enter your name."),
      email,
      password: z.string().min(8, "Use at least 8 characters for your password."),
      code: z.string().trim().length(6, "Enter the 6-digit code."),
    })
    .safeParse(req.body);
  if (!parsed.success) return sendError(res, 422, parsed.error.issues[0].message);
  const { name, password, code } = parsed.data;
  const address = parsed.data.email;
  try {
    if (!(await consumeSignupCode(address, code))) return sendError(res, 422, "That code is wrong or has expired.");
    await auth.api.signUpEmail({ body: { name, email: address, password } });
    const out = await auth.api.signInEmail({ body: { email: address, password } });
    res.status(201).json({ user: toUser(out.user), token: out.token });
  } catch (error) {
    sendAuthError(res, error, "We could not create your account.");
  }
});

authRouter.post("/logout", json, async (req, res) => {
  try {
    await auth.api.signOut({ headers: fromNodeHeaders(req.headers) });
  } catch {
    // Already signed out: nothing to do.
  }
  res.json({ message: "Signed out." });
});

authRouter.post("/forgot-password", json, async (req, res) => {
  const parsed = z.object({ email }).safeParse(req.body);
  if (!parsed.success) return sendError(res, 422, parsed.error.issues[0].message);
  // Same answer whether or not the account exists.
  await auth.api
    .requestPasswordReset({ body: { email: parsed.data.email, redirectTo: "/reset-password" } })
    .catch(() => undefined);
  res.json({ message: "If that email has an account, a reset link is on its way." });
});

// Google sign-in in the app uses a one-time code from a redirect. Better Auth's
// Google flow is a separate redirect, so this stays unavailable until it is wired up.
authRouter.post("/google/exchange", (_req, res) => {
  sendError(res, 501, "Google sign-in is not set up on this server yet.");
});
