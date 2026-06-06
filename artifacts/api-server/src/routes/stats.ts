import { Router } from "express";
import { db } from "@workspace/db";
import { itemsTable, listingsTable, commentsTable, metricsTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";

const router = Router();

router.get("/summary", async (req, res): Promise<void> => {
  const items = await db.select().from(itemsTable);
  const totalItems = items.length;
  const byStatus = {
    "on-sale": items.filter((i) => i.status === "on-sale").length,
    "sold": items.filter((i) => i.status === "sold").length,
    "finished": items.filter((i) => i.status === "finished").length,
  };

  const listings = await db.select().from(listingsTable).where(eq(listingsTable.active, true));
  const totalListings = listings.length;

  const comments = await db.select().from(commentsTable);
  const unreadComments = comments.filter((c) => !c.read).length;

  const metricsRows = await db.select().from(metricsTable);
  const totalViews = metricsRows.reduce((sum, m) => sum + m.views, 0);
  const totalLikes = metricsRows.reduce((sum, m) => sum + m.likes, 0);

  res.json({ totalItems, byStatus, totalListings, unreadComments, totalViews, totalLikes });
});

export default router;
