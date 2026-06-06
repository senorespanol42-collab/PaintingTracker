import { Router } from "express";
import { db } from "@workspace/db";
import { commentsTable, listingsTable, itemsTable, categoriesTable } from "@workspace/db";
import { eq, desc, sql } from "drizzle-orm";

const router = Router();

router.get("/", async (req, res): Promise<void> => {
  const comments = await db
    .select({
      id: commentsTable.id,
      listingId: commentsTable.listingId,
      itemId: itemsTable.id,
      itemName: itemsTable.name,
      platform: commentsTable.platform,
      commenterName: commentsTable.commenterName,
      externalId: commentsTable.externalId,
      text: commentsTable.text,
      url: commentsTable.url,
      timestamp: commentsTable.timestamp,
      read: commentsTable.read,
      createdAt: commentsTable.createdAt,
    })
    .from(commentsTable)
    .innerJoin(listingsTable, eq(commentsTable.listingId, listingsTable.id))
    .innerJoin(itemsTable, eq(listingsTable.itemId, itemsTable.id))
    .orderBy(desc(commentsTable.timestamp));
  res.json(comments);
});

router.put("/:id/read", async (req, res): Promise<void> => {
  const [comment] = await db
    .update(commentsTable)
    .set({ read: true })
    .where(eq(commentsTable.id, req.params.id))
    .returning();
  if (!comment) {
    res.status(404).json({ error: "Not found" });
    return;
  }

  const enriched = await db
    .select({
      id: commentsTable.id,
      listingId: commentsTable.listingId,
      itemId: itemsTable.id,
      itemName: itemsTable.name,
      platform: commentsTable.platform,
      commenterName: commentsTable.commenterName,
      externalId: commentsTable.externalId,
      text: commentsTable.text,
      url: commentsTable.url,
      timestamp: commentsTable.timestamp,
      read: commentsTable.read,
      createdAt: commentsTable.createdAt,
    })
    .from(commentsTable)
    .innerJoin(listingsTable, eq(commentsTable.listingId, listingsTable.id))
    .innerJoin(itemsTable, eq(listingsTable.itemId, itemsTable.id))
    .where(eq(commentsTable.id, req.params.id));

  res.json(enriched[0] ?? comment);
});

export default router;
