import { Router } from "express";
import { db } from "@workspace/db";
import { categoriesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { z } from "zod";

const router = Router();

const platformEnum = z.enum(["avito", "artmajeur", "vk", "telegram", "instagram", "facebook"]);

const createCategorySchema = z.object({
  name: z.string().min(1),
  allowedPlatforms: z.array(platformEnum).min(1),
});

const updateCategorySchema = z.object({
  name: z.string().min(1).optional(),
  allowedPlatforms: z.array(platformEnum).min(1).optional(),
});

router.get("/", async (req, res): Promise<void> => {
  const categories = await db
    .select()
    .from(categoriesTable)
    .orderBy(categoriesTable.createdAt);
  res.json(categories);
});

router.post("/", async (req, res): Promise<void> => {
  const result = createCategorySchema.safeParse(req.body);
  if (!result.success) {
    res.status(400).json({ error: "Validation error", details: result.error.issues });
    return;
  }
  const { name, allowedPlatforms } = result.data;
  const [category] = await db
    .insert(categoriesTable)
    .values({ name, allowedPlatforms })
    .returning();
  res.status(201).json(category);
});

router.get("/:id", async (req, res): Promise<void> => {
  const [category] = await db
    .select()
    .from(categoriesTable)
    .where(eq(categoriesTable.id, req.params.id));
  if (!category) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.json(category);
});

router.put("/:id", async (req, res): Promise<void> => {
  const result = updateCategorySchema.safeParse(req.body);
  if (!result.success) {
    res.status(400).json({ error: "Validation error", details: result.error.issues });
    return;
  }
  const updates: Record<string, unknown> = {};
  if (result.data.name !== undefined) updates.name = result.data.name;
  if (result.data.allowedPlatforms !== undefined) updates.allowedPlatforms = result.data.allowedPlatforms;
  if (Object.keys(updates).length === 0) {
    const [existing] = await db.select().from(categoriesTable).where(eq(categoriesTable.id, req.params.id));
    if (!existing) { res.status(404).json({ error: "Not found" }); return; }
    res.json(existing);
    return;
  }
  const [category] = await db
    .update(categoriesTable)
    .set(updates)
    .where(eq(categoriesTable.id, req.params.id))
    .returning();
  if (!category) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.json(category);
});

router.delete("/:id", async (req, res): Promise<void> => {
  await db.delete(categoriesTable).where(eq(categoriesTable.id, req.params.id));
  res.status(204).send();
});

export default router;
