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

// ─── connection test ──────────────────────────────────────────────
router.post("/:platform/test", async (req, res): Promise<void> => {
  const platform = req.params.platform;
  if (!PLATFORM_KEYS[platform]) {
    res.status(400).json({ error: "Unknown platform" });
    return;
  }

  const [row] = await db
    .select()
    .from(platformSettingsTable)
    .where(eq(platformSettingsTable.platform, platform));

  const creds = (row?.credentials as Record<string, string>) ?? {};
  const required = PLATFORM_KEYS[platform];
  const missing = required.filter((k) => !creds[k]);

  if (missing.length > 0) {
    res.json({ ok: false, info: null, error: `Не заполнены поля: ${missing.join(", ")}` });
    return;
  }

  try {
    let info: string;

    if (platform === "telegram") {
      const r = await fetch(`https://api.telegram.org/bot${creds.bot_token}/getMe`);
      const d = await r.json() as { ok: boolean; result?: { first_name: string; username: string }; description?: string };
      if (!d.ok) throw new Error(d.description ?? "Telegram API error");
      info = `Бот: @${d.result!.username} (${d.result!.first_name})`;

    } else if (platform === "vk") {
      const r = await fetch(
        `https://api.vk.com/method/groups.getById?group_id=${creds.group_id}&access_token=${creds.access_token}&v=5.131`
      );
      const d = await r.json() as { response?: Array<{ name: string; screen_name: string }>; error?: { error_msg: string } };
      if (d.error) throw new Error(d.error.error_msg);
      const g = d.response![0];
      info = `Группа: ${g.name} (@${g.screen_name})`;

    } else if (platform === "avito") {
      const tokenRes = await fetch("https://api.avito.ru/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "client_credentials",
          client_id: creds.client_id,
          client_secret: creds.client_secret,
        }),
      });
      const tokenData = await tokenRes.json() as { access_token?: string; error_description?: string; error?: string };
      if (!tokenData.access_token) throw new Error(tokenData.error_description ?? tokenData.error ?? "Auth failed");

      const selfRes = await fetch("https://api.avito.ru/core/v1/accounts/self", {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      });
      const selfData = await selfRes.json() as { id?: number; name?: string; email?: string; error?: { message: string } };
      if (selfData.error) throw new Error(selfData.error.message);
      info = `Аккаунт: ${selfData.name ?? selfData.email ?? selfData.id}`;

    } else if (platform === "artmajeur") {
      const credentials = Buffer.from(`${creds.username}:${creds.api_key}`).toString("base64");
      const r = await fetch(`https://www.artmajeur.com/api/v1/artists/${creds.artist_id}`, {
        headers: { Authorization: `Basic ${credentials}` },
      });
      if (!r.ok) throw new Error(`HTTP ${r.status}: ${r.statusText}`);
      const d = await r.json() as { username?: string; fullname?: string; error?: string };
      if (d.error) throw new Error(d.error);
      info = `Художник: ${d.fullname ?? d.username ?? creds.username}`;

    } else if (platform === "instagram") {
      const r = await fetch(
        `https://graph.facebook.com/v18.0/${creds.user_id}?fields=id,name,username&access_token=${creds.access_token}`
      );
      const d = await r.json() as { id?: string; name?: string; username?: string; error?: { message: string } };
      if (d.error) throw new Error(d.error.message);
      info = `Аккаунт: ${d.username ? "@" + d.username : d.name ?? d.id}`;

    } else if (platform === "facebook") {
      const r = await fetch(
        `https://graph.facebook.com/v18.0/${creds.page_id}?fields=id,name&access_token=${creds.page_access_token}`
      );
      const d = await r.json() as { id?: string; name?: string; error?: { message: string } };
      if (d.error) throw new Error(d.error.message);
      info = `Страница: ${d.name ?? d.id}`;

    } else {
      throw new Error("Unknown platform");
    }

    res.json({ ok: true, info, error: null });
  } catch (e) {
    res.json({ ok: false, info: null, error: String(e).replace(/^Error:\s*/, "") });
  }
});

export default router;
export { PLATFORM_KEYS };
