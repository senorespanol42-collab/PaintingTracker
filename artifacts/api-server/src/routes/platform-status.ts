import { Router } from "express";
import { getPlatformStatus } from "../lib/publishers";

const router = Router();

router.get("/", async (_req, res): Promise<void> => {
  const status = await getPlatformStatus();
  res.json(status);
});

export default router;
