import { Router } from "express";
import { healthRouter } from "./health.js";
import { meRouter } from "./me.js";

// Every API route group is registered here.
export const apiRouter = Router();

apiRouter.use(healthRouter);
apiRouter.use(meRouter);
