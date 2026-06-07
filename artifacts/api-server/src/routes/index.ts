import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import playersRouter from "./players";
import coachesRouter from "./coaches";
import tournamentsRouter from "./tournaments";
import adminRouter from "./admin";
import storageRouter from "./storage";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(playersRouter);
router.use(coachesRouter);
router.use(tournamentsRouter);
router.use(adminRouter);
router.use(storageRouter);

export default router;
