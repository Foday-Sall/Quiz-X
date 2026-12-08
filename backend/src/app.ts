import express from "express";
import { toNodeHandler } from "better-auth/node";
import { auth } from "./lib/auth.js";
import { securityHeaders, corsForFrontend, authRateLimit } from "./middleware/security.js";
import { apiRouter } from "./routes/index.js";

export const app = express();

app.use(securityHeaders);
app.use(corsForFrontend);

// Auth routes are mounted before the JSON body parser.
app.use("/api/auth", authRateLimit);
app.all("/api/auth/*splat", toNodeHandler(auth));

app.use(express.json());
app.use(apiRouter);
