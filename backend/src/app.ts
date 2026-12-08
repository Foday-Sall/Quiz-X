import express from "express";
import path from "node:path";
import { toNodeHandler } from "better-auth/node";
import { auth } from "./lib/auth.js";
import { securityHeaders, corsForFrontend, authRateLimit } from "./middleware/security.js";
import { authRouter } from "./routes/auth.js";
import { apiRouter } from "./routes/index.js";

export const app = express();

app.use(securityHeaders);
app.use(corsForFrontend);

// Uploaded profile photos are public files.
app.use("/uploads", express.static(path.resolve("uploads")));

// Order matters: the app's auth routes (/api/auth/login, /register, ...) first,
// then Better Auth's own endpoints (/api/auth/sign-in/email, ...), then the rest of the API.
app.use("/api/auth", authRateLimit, authRouter);
app.all("/api/auth/*splat", toNodeHandler(auth));
app.use("/api", express.json(), apiRouter);
