import { Router } from "express";
import { getPlatformStatus } from "../lib/publishers";

const router = Router();

router.get("/", (_req, res) => {
  res.json(getPlatformStatus());
});

export default router;
