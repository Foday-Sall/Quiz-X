import { Router } from "express";
import { healthRouter } from "./health.js";
import { meRouter } from "./me.js";
import { progressRouter } from "./progress.js";
import { attemptsRouter } from "./attempts.js";
import { papersRouter } from "./papers.js";
import { profileRouter } from "./profile.js";

// Every API route group is registered here.
export const apiRouter = Router();

apiRouter.use(healthRouter);
apiRouter.use(meRouter);
apiRouter.use(progressRouter);
apiRouter.use(attemptsRouter);
apiRouter.use(papersRouter);
apiRouter.use(profileRouter);
