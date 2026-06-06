import { Router } from "express";
import { db } from "@workspace/db";
import {
  itemsTable,
  categoriesTable,
  listingsTable,
  metricsTable,
  commentsTable,
} from "@workspace/db";
import { eq, and, sql } from "drizzle-orm";
import { z } from "zod";
import path from "path";
import fs from "fs/promises";
import {
  publishToTelegram,
  publishToVK,
  publishToAvito,
  publishToArtMajeur,
  publishToInstagram,
  publishToFacebook,
} from "../lib/publishers";

const router = Router();

const platformEnum = z.enum(["avito", "artmajeur", "vk", "telegram", "instagram", "facebook"]);
const statusEnum = z.enum(["on-sale", "sold", "finished"]);

const createItemSchema = z.object({
  name: z.string().min(1),
  price: z.number().positive(),
  gallery: z.string().optional(),
  status: statusEnum,
  categoryId: z.string().uuid(),
  imageBase64: z.string().optional(),
});

const updateItemSchema = z.object({
  name: z.string().min(1).optional(),
  price: z.number().positive().optional(),
  gallery: z.string().optional(),
  status: statusEnum.optional(),
  categoryId: z.string().uuid().optional(),
  imageBase64: z.string().optional(),
});

const workspaceRoot = process.cwd().endsWith(path.join("artifacts", "api-server"))
  ? path.resolve(process.cwd(), "../..")
  : process.cwd();

async function saveImage(itemId: string, base64: string): Promise<string> {
  const matches = base64.match(/^data:([a-z/]+);base64,(.+)$/);
  if (!matches) throw new Error("Invalid image format");
  const mimeType = matches[1];
  const data = matches[2];
  const allowed = ["image/jpeg", "image/png", "image/webp"];
  if (!allowed.includes(mimeType)) throw new Error("Invalid image type");
  const buf = Buffer.from(data, "base64");
  if (buf.length > 10 * 1024 * 1024) throw new Error("Image too large");
  const ext = mimeType.split("/")[1];
  const dir = path.resolve(workspaceRoot, "artifacts/api-server/data/images", itemId);
  await fs.mkdir(dir, { recursive: true });
  const filename = `image.${ext}`;
  await fs.writeFile(path.join(dir, filename), buf);
  return `/api/images/${itemId}/${filename}`;
}

async function enrichItem(item: typeof itemsTable.$inferSelect) {
  const [category] = await db
    .select()
    .from(categoriesTable)
    .where(eq(categoriesTable.id, item.categoryId));
  return {
    ...item,
    price: parseFloat(item.price as string),
    categoryName: category?.name ?? "",
    allowedPlatforms: category?.allowedPlatforms ?? [],
  };
}

router.get("/", async (req, res): Promise<void> => {
  const statusFilter = req.query.status as string | undefined;
  const categoryIdFilter = req.query.categoryId as string | undefined;

  const conditions = [];
  if (statusFilter) conditions.push(eq(itemsTable.status, statusFilter));
  if (categoryIdFilter) conditions.push(eq(itemsTable.categoryId, categoryIdFilter));

  const items = await db
    .select()
    .from(itemsTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(itemsTable.createdAt);

  const enriched = await Promise.all(items.map(enrichItem));
  res.json(enriched);
});

router.post("/", async (req, res): Promise<void> => {
  const result = createItemSchema.safeParse(req.body);
  if (!result.success) {
    res.status(400).json({ error: "Validation error", details: result.error.issues });
    return;
  }
  const { name, price, gallery, status, categoryId, imageBase64 } = result.data;

  const [category] = await db
    .select()
    .from(categoriesTable)
    .where(eq(categoriesTable.id, categoryId));
  if (!category) {
    res.status(400).json({ error: "Category not found" });
    return;
  }

  const [item] = await db
    .insert(itemsTable)
    .values({ name, price: price.toString(), gallery, status, categoryId })
    .returning();

  let imageUrl: string | undefined;
  if (imageBase64) {
    try {
      imageUrl = await saveImage(item.id, imageBase64);
      await db.update(itemsTable).set({ imageUrl }).where(eq(itemsTable.id, item.id));
    } catch {
      // non-fatal
    }
  }

  res.status(201).json(await enrichItem({ ...item, imageUrl: imageUrl ?? null }));
});

router.get("/:id", async (req, res): Promise<void> => {
  const [item] = await db
    .select()
    .from(itemsTable)
    .where(eq(itemsTable.id, req.params.id));
  if (!item) {
    res.status(404).json({ error: "Not found" });
    return;
  }

  const listings = await db
    .select()
    .from(listingsTable)
    .where(eq(listingsTable.itemId, item.id));

  const enriched = await enrichItem(item);
  res.json({ ...enriched, listings });
});

router.put("/:id", async (req, res): Promise<void> => {
  const result = updateItemSchema.safeParse(req.body);
  if (!result.success) {
    res.status(400).json({ error: "Validation error", details: result.error.issues });
    return;
  }

  const [existing] = await db
    .select()
    .from(itemsTable)
    .where(eq(itemsTable.id, req.params.id));
  if (!existing) {
    res.status(404).json({ error: "Not found" });
    return;
  }

  if (existing.status === "finished" && result.data.status && result.data.status !== "finished") {
    res.status(400).json({ error: "Cannot change status from finished" });
    return;
  }

  const { imageBase64, ...rest } = result.data;
  const updates: Record<string, unknown> = {};
  if (rest.name !== undefined) updates.name = rest.name;
  if (rest.price !== undefined) updates.price = rest.price.toString();
  if (rest.gallery !== undefined) updates.gallery = rest.gallery;
  if (rest.status !== undefined) updates.status = rest.status;
  if (rest.categoryId !== undefined) updates.categoryId = rest.categoryId;

  if (imageBase64) {
    try {
      updates.imageUrl = await saveImage(req.params.id, imageBase64);
    } catch {
      // non-fatal
    }
  }

  const [item] = await db
    .update(itemsTable)
    .set(updates)
    .where(eq(itemsTable.id, req.params.id))
    .returning();

  res.json(await enrichItem(item));
});

router.delete("/:id", async (req, res): Promise<void> => {
  const [item] = await db
    .select()
    .from(itemsTable)
    .where(eq(itemsTable.id, req.params.id));
  if (!item) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  await db.delete(itemsTable).where(eq(itemsTable.id, req.params.id));
  res.status(204).send();
});

router.post("/:id/publish", async (req, res): Promise<void> => {
  const schema = z.object({ platforms: z.array(platformEnum).min(1) });
  const result = schema.safeParse(req.body);
  if (!result.success) {
    res.status(400).json({ error: "Validation error", details: result.error.issues });
    return;
  }

  const [item] = await db
    .select()
    .from(itemsTable)
    .where(eq(itemsTable.id, req.params.id));
  if (!item) {
    res.status(404).json({ error: "Not found" });
    return;
  }

  const [category] = await db
    .select()
    .from(categoriesTable)
    .where(eq(categoriesTable.id, item.categoryId));

  const allowedPlatforms = category?.allowedPlatforms ?? [];
  const invalid = result.data.platforms.filter((p) => !allowedPlatforms.includes(p));
  if (invalid.length > 0) {
    res.status(400).json({ error: `Platforms not allowed for this category: ${invalid.join(", ")}` });
    return;
  }

  const enrichedItem = await enrichItem(item);
  const itemData = {
    id: item.id,
    name: item.name,
    price: parseFloat(item.price as string),
    gallery: item.gallery ?? null,
    categoryName: enrichedItem.categoryName,
    imageUrl: item.imageUrl ?? null,
  };

  const publishResults = await Promise.all(
    result.data.platforms.map(async (platform) => {
      let apiResult: { success: boolean; url: string | null; error: string | null };
      switch (platform) {
        case "telegram":   apiResult = await publishToTelegram(itemData); break;
        case "vk":         apiResult = await publishToVK(itemData); break;
        case "avito":      apiResult = await publishToAvito(itemData); break;
        case "artmajeur":  apiResult = await publishToArtMajeur(itemData); break;
        case "instagram":  apiResult = await publishToInstagram(itemData); break;
        case "facebook":   apiResult = await publishToFacebook(itemData); break;
        default:           apiResult = { success: false, url: null, error: "Unknown platform" };
      }

      if (apiResult.success) {
        try {
          const [listing] = await db
            .insert(listingsTable)
            .values({ itemId: item.id, platform, active: true, url: apiResult.url })
            .returning();
          return { platform, success: true, listingId: listing.id, url: apiResult.url, error: null };
        } catch (err) {
          return { platform, success: true, listingId: null, url: apiResult.url, error: null };
        }
      }
      return { platform, success: false, listingId: null, url: null, error: apiResult.error };
    })
  );

  const anySuccess = publishResults.some((r) => r.success);
  if (anySuccess && item.status !== "sold" && item.status !== "finished") {
    await db
      .update(itemsTable)
      .set({ status: "on-sale" })
      .where(eq(itemsTable.id, item.id));
  }

  res.json(publishResults);
});

router.get("/:id/metrics", async (req, res): Promise<void> => {
  const listings = await db
    .select()
    .from(listingsTable)
    .where(and(eq(listingsTable.itemId, req.params.id), eq(listingsTable.active, true)));

  const metrics = await Promise.all(
    listings.map(async (listing) => {
      const [latest] = await db
        .select()
        .from(metricsTable)
        .where(eq(metricsTable.listingId, listing.id))
        .orderBy(metricsTable.fetchedAt)
        .limit(1);
      return {
        platform: listing.platform,
        listingId: listing.id,
        views: latest?.views ?? 0,
        likes: latest?.likes ?? 0,
        fetchedAt: latest?.fetchedAt ?? null,
      };
    })
  );

  res.json(metrics);
});

router.post("/:id/metrics/refresh", async (req, res): Promise<void> => {
  const listings = await db
    .select()
    .from(listingsTable)
    .where(and(eq(listingsTable.itemId, req.params.id), eq(listingsTable.active, true)));

  const metrics = await Promise.all(
    listings.map(async (listing) => {
      const views = Math.floor(Math.random() * 200);
      const likes = Math.floor(Math.random() * 50);
      const [metric] = await db
        .insert(metricsTable)
        .values({ listingId: listing.id, views, likes })
        .returning();
      return {
        platform: listing.platform,
        listingId: listing.id,
        views: metric.views,
        likes: metric.likes,
        fetchedAt: metric.fetchedAt,
      };
    })
  );

  res.json(metrics);
});

export default router;
