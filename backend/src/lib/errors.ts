import type { Response } from "express";

/** Sends an error in the shape the React app reads: { message }. */
export function sendError(res: Response, status: number, message: string) {
  res.status(status).json({ message });
}

/** Turns a Better Auth error into a friendly { message } response. */
export function sendAuthError(res: Response, error: unknown, fallback = "Something went wrong. Please try again.") {
  const e = error as { statusCode?: number; body?: { message?: string }; message?: string };
  const status = typeof e.statusCode === "number" ? e.statusCode : 400;
  sendError(res, status, e.body?.message ?? e.message ?? fallback);
}
