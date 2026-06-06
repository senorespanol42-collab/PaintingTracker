import { Router, type IRouter } from "express";
import healthRouter from "./health";
import categoriesRouter from "./categories";
import itemsRouter from "./items";
import commentsRouter from "./comments";
import statsRouter from "./stats";
import platformStatusRouter from "./platform-status";
import platformSettingsRouter from "./platform-settings";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/categories", categoriesRouter);
router.use("/items", itemsRouter);
router.use("/comments", commentsRouter);
router.use("/stats", statsRouter);
router.use("/platform-status", platformStatusRouter);
router.use("/platform-settings", platformSettingsRouter);

export default router;
