import { Router } from "express";
import { db } from "@workspace/db";
import { platformSettingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { z } from "zod";

const router = Router();

const PLATFORM_KEYS: Record<string, string[]> = {
  telegram: ["bot_token", "channel_id"],
  vk: ["access_token", "group_id"],
  avito: ["client_id", "client_secret", "user_id"],
  artmajeur: ["username", "api_key", "artist_id"],
  instagram: ["access_token", "user_id"],
  facebook: ["page_access_token", "page_id"],
};

const SECRET_KEYS = ["bot_token", "access_token", "client_secret", "api_key", "page_access_token"];

function maskValue(key: string, value: string): string {
  if (!SECRET_KEYS.includes(key)) return value;
  if (value.length <= 8) return "••••••••";
  return value.slice(0, 4) + "••••••••" + value.slice(-4);
}

router.get("/", async (_req, res): Promise<void> => {
  const rows = await db.select().from(platformSettingsTable);
  const byPlatform = Object.fromEntries(rows.map((r) => [r.platform, r.credentials as Record<string, string>]));

  const result = Object.entries(PLATFORM_KEYS).map(([platform, keys]) => {
    const creds = byPlatform[platform] ?? {};
    const configured = keys.every((k) => !!(creds[k]));
    const missing = keys.filter((k) => !creds[k]);
    const masked = Object.fromEntries(
      Object.entries(creds).map(([k, v]) => [k, maskValue(k, v)])
    );
    return { platform, configured, missing, credentials: masked };
  });

  res.json(result);
});

router.put("/:platform", async (req, res): Promise<void> => {
  const platform = req.params.platform;
  if (!PLATFORM_KEYS[platform]) {
    res.status(400).json({ error: "Unknown platform" });
    return;
  }

  const schema = z.record(z.string(), z.string());
  const result = schema.safeParse(req.body);
  if (!result.success) {
    res.status(400).json({ error: "Validation error" });
    return;
  }

  const incoming = result.data;
  const allowedKeys = PLATFORM_KEYS[platform];

  const [existing] = await db
    .select()
    .from(platformSettingsTable)
    .where(eq(platformSettingsTable.platform, platform));

  const existingCreds = (existing?.credentials as Record<string, string>) ?? {};

  const merged: Record<string, string> = { ...existingCreds };
  for (const key of allowedKeys) {
    const val = incoming[key];
    if (val !== undefined) {
      if (val === "") {
        delete merged[key];
      } else if (!val.includes("••")) {
        merged[key] = val;
      }
    }
  }

  await db
    .insert(platformSettingsTable)
    .values({ platform, credentials: merged })
    .onConflictDoUpdate({
      target: platformSettingsTable.platform,
      set: { credentials: merged, updatedAt: new Date() },
    });

  const configured = allowedKeys.every((k) => !!merged[k]);
  const missing = allowedKeys.filter((k) => !merged[k]);
  const maskedCreds = Object.fromEntries(
    Object.entries(merged).map(([k, v]) => [k, maskValue(k, v)])
  );

  res.json({ platform, configured, missing, credentials: maskedCreds });
});

router.delete("/:platform", async (req, res): Promise<void> => {
  const platform = req.params.platform;
  if (!PLATFORM_KEYS[platform]) {
    res.status(400).json({ error: "Unknown platform" });
    return;
  }
  await db.delete(platformSettingsTable).where(eq(platformSettingsTable.platform, platform));
  res.status(204).send();
});

export default router;
export { PLATFORM_KEYS };
