import fs from "fs/promises";
import path from "path";

export interface PublishResult {
  platform: string;
  success: boolean;
  url: string | null;
  error: string | null;
}

export interface ItemData {
  id: string;
  name: string;
  price: number;
  gallery: string | null;
  categoryName: string;
  imageUrl: string | null;
}

const workspaceRoot = process.cwd().endsWith(path.join("artifacts", "api-server"))
  ? path.resolve(process.cwd(), "../..")
  : process.cwd();

async function getImageBuffer(itemId: string): Promise<{ buffer: Buffer; ext: string } | null> {
  const dir = path.resolve(workspaceRoot, "artifacts/api-server/data/images", itemId);
  try {
    const files = await fs.readdir(dir);
    const imgFile = files.find((f) => /\.(jpg|jpeg|png|webp)$/i.test(f));
    if (!imgFile) return null;
    const buffer = await fs.readFile(path.join(dir, imgFile));
    const ext = imgFile.split(".").pop()!.toLowerCase();
    return { buffer, ext };
  } catch {
    return null;
  }
}

function getPublicImageUrl(item: ItemData): string | null {
  if (!item.imageUrl) return null;
  const domain = process.env.REPLIT_DEV_DOMAIN;
  if (!domain) return null;
  return `https://${domain}${item.imageUrl}`;
}

function formatCaption(item: ItemData): string {
  const price = new Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB", maximumFractionDigits: 0 }).format(item.price);
  const lines = [`🎨 ${item.name}`, `💰 ${price}`, `📦 ${item.categoryName}`];
  if (item.gallery) lines.push(`📍 ${item.gallery}`);
  return lines.join("\n");
}

// ────────────────────────────────────────────────
// TELEGRAM
// ────────────────────────────────────────────────
export async function publishToTelegram(item: ItemData): Promise<PublishResult> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const channelId = process.env.TELEGRAM_CHANNEL_ID;
  if (!token || !channelId) {
    return { platform: "telegram", success: false, url: null, error: "Не настроено: установите TELEGRAM_BOT_TOKEN и TELEGRAM_CHANNEL_ID" };
  }

  const caption = formatCaption(item);
  const base = `https://api.telegram.org/bot${token}`;
  const img = await getImageBuffer(item.id);

  try {
    let messageId: number;
    if (img) {
      const form = new FormData();
      form.append("chat_id", channelId);
      form.append("caption", caption);
      const blob = new Blob([img.buffer], { type: `image/${img.ext === "jpg" ? "jpeg" : img.ext}` });
      form.append("photo", blob, `image.${img.ext}`);
      const r = await fetch(`${base}/sendPhoto`, { method: "POST", body: form });
      const data = await r.json() as { ok: boolean; result?: { message_id: number }; description?: string };
      if (!data.ok) throw new Error(data.description ?? "Telegram API error");
      messageId = data.result!.message_id;
    } else {
      const r = await fetch(`${base}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: channelId, text: caption }),
      });
      const data = await r.json() as { ok: boolean; result?: { message_id: number }; description?: string };
      if (!data.ok) throw new Error(data.description ?? "Telegram API error");
      messageId = data.result!.message_id;
    }

    const channelSlug = channelId.startsWith("@") ? channelId.slice(1) : channelId;
    const url = `https://t.me/${channelSlug}/${messageId}`;
    return { platform: "telegram", success: true, url, error: null };
  } catch (e) {
    return { platform: "telegram", success: false, url: null, error: String(e) };
  }
}

// ────────────────────────────────────────────────
// VKONTAKTE
// ────────────────────────────────────────────────
export async function publishToVK(item: ItemData): Promise<PublishResult> {
  const token = process.env.VK_ACCESS_TOKEN;
  const groupId = process.env.VK_GROUP_ID;
  if (!token || !groupId) {
    return { platform: "vk", success: false, url: null, error: "Не настроено: установите VK_ACCESS_TOKEN и VK_GROUP_ID" };
  }

  const message = formatCaption(item);
  const v = "5.131";
  const ownerId = `-${groupId}`;

  try {
    let attachments = "";
    const img = await getImageBuffer(item.id);

    if (img) {
      const uploadServerRes = await fetch(
        `https://api.vk.com/method/photos.getWallUploadServer?group_id=${groupId}&access_token=${token}&v=${v}`
      );
      const uploadServerData = await uploadServerRes.json() as { response?: { upload_url: string }; error?: { error_msg: string } };
      if (uploadServerData.error) throw new Error(uploadServerData.error.error_msg);

      const uploadUrl = uploadServerData.response!.upload_url;
      const form = new FormData();
      const blob = new Blob([img.buffer], { type: `image/${img.ext === "jpg" ? "jpeg" : img.ext}` });
      form.append("photo", blob, `photo.${img.ext}`);
      const uploadRes = await fetch(uploadUrl, { method: "POST", body: form });
      const uploadData = await uploadRes.json() as { server: number; photo: string; hash: string };

      const saveRes = await fetch(
        `https://api.vk.com/method/photos.saveWallPhoto?group_id=${groupId}&server=${uploadData.server}&photo=${encodeURIComponent(uploadData.photo)}&hash=${uploadData.hash}&access_token=${token}&v=${v}`,
        { method: "POST" }
      );
      const saveData = await saveRes.json() as { response?: Array<{ id: number; owner_id: number }>; error?: { error_msg: string } };
      if (saveData.error) throw new Error(saveData.error.error_msg);
      const photo = saveData.response![0];
      attachments = `photo${photo.owner_id}_${photo.id}`;
    }

    const postRes = await fetch(
      `https://api.vk.com/method/wall.post?owner_id=${ownerId}&message=${encodeURIComponent(message)}&attachments=${attachments}&from_group=1&access_token=${token}&v=${v}`,
      { method: "POST" }
    );
    const postData = await postRes.json() as { response?: { post_id: number }; error?: { error_msg: string } };
    if (postData.error) throw new Error(postData.error.error_msg);

    const postId = postData.response!.post_id;
    const url = `https://vk.com/wall${ownerId}_${postId}`;
    return { platform: "vk", success: true, url, error: null };
  } catch (e) {
    return { platform: "vk", success: false, url: null, error: String(e) };
  }
}

// ────────────────────────────────────────────────
// AVITO
// ────────────────────────────────────────────────
export async function publishToAvito(item: ItemData): Promise<PublishResult> {
  const clientId = process.env.AVITO_CLIENT_ID;
  const clientSecret = process.env.AVITO_CLIENT_SECRET;
  const userId = process.env.AVITO_USER_ID;
  if (!clientId || !clientSecret || !userId) {
    return { platform: "avito", success: false, url: null, error: "Не настроено: установите AVITO_CLIENT_ID, AVITO_CLIENT_SECRET, AVITO_USER_ID" };
  }

  try {
    const tokenRes = await fetch("https://api.avito.ru/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ grant_type: "client_credentials", client_id: clientId, client_secret: clientSecret }),
    });
    const tokenData = await tokenRes.json() as { access_token?: string; error?: string; error_description?: string };
    if (!tokenData.access_token) throw new Error(tokenData.error_description ?? tokenData.error ?? "Avito auth failed");
    const accessToken = tokenData.access_token;

    const price = Math.round(item.price);
    const body = {
      category: { id: 84 },
      title: item.name,
      description: formatCaption(item),
      price,
      address: item.gallery ?? "Москва",
      contact: { phone: { show: true } },
    };

    const itemRes = await fetch(`https://api.avito.ru/core/v1/accounts/${userId}/items`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${accessToken}` },
      body: JSON.stringify(body),
    });
    const itemData = await itemRes.json() as { id?: number; status?: string; url?: string; errors?: Array<{ message: string }> };
    if (itemData.errors && itemData.errors.length > 0) throw new Error(itemData.errors.map((e) => e.message).join(", "));
    if (!itemData.id) throw new Error(`Avito вернул: ${JSON.stringify(itemData)}`);

    const url = itemData.url ?? `https://www.avito.ru/profile/${userId}/active`;
    return { platform: "avito", success: true, url, error: null };
  } catch (e) {
    return { platform: "avito", success: false, url: null, error: String(e) };
  }
}

// ────────────────────────────────────────────────
// ARTMAJEUR
// ────────────────────────────────────────────────
export async function publishToArtMajeur(item: ItemData): Promise<PublishResult> {
  const username = process.env.ARTMAJEUR_USERNAME;
  const apiKey = process.env.ARTMAJEUR_API_KEY;
  const artistId = process.env.ARTMAJEUR_ARTIST_ID;
  if (!username || !apiKey || !artistId) {
    return { platform: "artmajeur", success: false, url: null, error: "Не настроено: установите ARTMAJEUR_USERNAME, ARTMAJEUR_API_KEY, ARTMAJEUR_ARTIST_ID" };
  }

  try {
    const credentials = Buffer.from(`${username}:${apiKey}`).toString("base64");
    const price = Math.round(item.price / 90);

    const form = new FormData();
    form.append("artwork[title]", item.name);
    form.append("artwork[price]", String(price));
    form.append("artwork[currency]", "EUR");
    form.append("artwork[description]", item.gallery ?? item.categoryName);
    form.append("artwork[mediumId]", "1");
    form.append("artwork[categoryId]", "1");
    form.append("artwork[isForSale]", "true");

    const img = await getImageBuffer(item.id);
    if (img) {
      const blob = new Blob([img.buffer], { type: `image/${img.ext === "jpg" ? "jpeg" : img.ext}` });
      form.append("artwork[mainImage]", blob, `image.${img.ext}`);
    }

    const r = await fetch(`https://www.artmajeur.com/api/v1/artists/${artistId}/artworks`, {
      method: "POST",
      headers: { Authorization: `Basic ${credentials}` },
      body: form,
    });

    const data = await r.json() as { id?: number; name_url?: string; errors?: Record<string, string[]> };
    if (data.errors) {
      const msgs = Object.values(data.errors).flat().join(", ");
      throw new Error(msgs);
    }
    if (!data.id) throw new Error(`ArtMajeur вернул: ${JSON.stringify(data)}`);

    const url = data.name_url
      ? `https://www.artmajeur.com/${username}/art-gallery/null/${data.id}/${data.name_url}`
      : `https://www.artmajeur.com/${username}`;
    return { platform: "artmajeur", success: true, url, error: null };
  } catch (e) {
    return { platform: "artmajeur", success: false, url: null, error: String(e) };
  }
}

// ────────────────────────────────────────────────
// INSTAGRAM
// ────────────────────────────────────────────────
export async function publishToInstagram(item: ItemData): Promise<PublishResult> {
  const accessToken = process.env.INSTAGRAM_ACCESS_TOKEN;
  const userId = process.env.INSTAGRAM_USER_ID;
  if (!accessToken || !userId) {
    return { platform: "instagram", success: false, url: null, error: "Не настроено: установите INSTAGRAM_ACCESS_TOKEN и INSTAGRAM_USER_ID" };
  }

  const imageUrl = getPublicImageUrl(item);
  if (!imageUrl) {
    return { platform: "instagram", success: false, url: null, error: "Для Instagram нужно изображение товара и настроенный домен (REPLIT_DEV_DOMAIN)" };
  }

  const caption = formatCaption(item);

  try {
    const containerRes = await fetch(
      `https://graph.facebook.com/v18.0/${userId}/media?image_url=${encodeURIComponent(imageUrl)}&caption=${encodeURIComponent(caption)}&access_token=${accessToken}`,
      { method: "POST" }
    );
    const containerData = await containerRes.json() as { id?: string; error?: { message: string } };
    if (containerData.error) throw new Error(containerData.error.message);
    if (!containerData.id) throw new Error("Не удалось создать медиа-контейнер Instagram");

    await new Promise((r) => setTimeout(r, 2000));

    const publishRes = await fetch(
      `https://graph.facebook.com/v18.0/${userId}/media_publish?creation_id=${containerData.id}&access_token=${accessToken}`,
      { method: "POST" }
    );
    const publishData = await publishRes.json() as { id?: string; error?: { message: string } };
    if (publishData.error) throw new Error(publishData.error.message);

    const url = `https://www.instagram.com/p/${publishData.id}/`;
    return { platform: "instagram", success: true, url, error: null };
  } catch (e) {
    return { platform: "instagram", success: false, url: null, error: String(e) };
  }
}

// ────────────────────────────────────────────────
// FACEBOOK
// ────────────────────────────────────────────────
export async function publishToFacebook(item: ItemData): Promise<PublishResult> {
  const accessToken = process.env.FACEBOOK_PAGE_ACCESS_TOKEN;
  const pageId = process.env.FACEBOOK_PAGE_ID;
  if (!accessToken || !pageId) {
    return { platform: "facebook", success: false, url: null, error: "Не настроено: установите FACEBOOK_PAGE_ACCESS_TOKEN и FACEBOOK_PAGE_ID" };
  }

  const message = formatCaption(item);
  const imageUrl = getPublicImageUrl(item);

  try {
    let postId: string;

    if (imageUrl) {
      const r = await fetch(`https://graph.facebook.com/v18.0/${pageId}/photos`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: imageUrl, message, access_token: accessToken }),
      });
      const data = await r.json() as { post_id?: string; id?: string; error?: { message: string } };
      if (data.error) throw new Error(data.error.message);
      postId = data.post_id ?? data.id ?? "";
    } else {
      const r = await fetch(`https://graph.facebook.com/v18.0/${pageId}/feed`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, access_token: accessToken }),
      });
      const data = await r.json() as { id?: string; error?: { message: string } };
      if (data.error) throw new Error(data.error.message);
      postId = data.id ?? "";
    }

    const parts = postId.split("_");
    const numericPostId = parts[parts.length - 1];
    const url = `https://www.facebook.com/${pageId}/posts/${numericPostId}`;
    return { platform: "facebook", success: true, url, error: null };
  } catch (e) {
    return { platform: "facebook", success: false, url: null, error: String(e) };
  }
}

// ────────────────────────────────────────────────
// PLATFORM STATUS
// ────────────────────────────────────────────────
export function getPlatformStatus(): Record<string, { configured: boolean; missing: string[] }> {
  return {
    telegram: {
      configured: !!(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHANNEL_ID),
      missing: [
        ...(!process.env.TELEGRAM_BOT_TOKEN ? ["TELEGRAM_BOT_TOKEN"] : []),
        ...(!process.env.TELEGRAM_CHANNEL_ID ? ["TELEGRAM_CHANNEL_ID"] : []),
      ],
    },
    vk: {
      configured: !!(process.env.VK_ACCESS_TOKEN && process.env.VK_GROUP_ID),
      missing: [
        ...(!process.env.VK_ACCESS_TOKEN ? ["VK_ACCESS_TOKEN"] : []),
        ...(!process.env.VK_GROUP_ID ? ["VK_GROUP_ID"] : []),
      ],
    },
    avito: {
      configured: !!(process.env.AVITO_CLIENT_ID && process.env.AVITO_CLIENT_SECRET && process.env.AVITO_USER_ID),
      missing: [
        ...(!process.env.AVITO_CLIENT_ID ? ["AVITO_CLIENT_ID"] : []),
        ...(!process.env.AVITO_CLIENT_SECRET ? ["AVITO_CLIENT_SECRET"] : []),
        ...(!process.env.AVITO_USER_ID ? ["AVITO_USER_ID"] : []),
      ],
    },
    artmajeur: {
      configured: !!(process.env.ARTMAJEUR_USERNAME && process.env.ARTMAJEUR_API_KEY && process.env.ARTMAJEUR_ARTIST_ID),
      missing: [
        ...(!process.env.ARTMAJEUR_USERNAME ? ["ARTMAJEUR_USERNAME"] : []),
        ...(!process.env.ARTMAJEUR_API_KEY ? ["ARTMAJEUR_API_KEY"] : []),
        ...(!process.env.ARTMAJEUR_ARTIST_ID ? ["ARTMAJEUR_ARTIST_ID"] : []),
      ],
    },
    instagram: {
      configured: !!(process.env.INSTAGRAM_ACCESS_TOKEN && process.env.INSTAGRAM_USER_ID),
      missing: [
        ...(!process.env.INSTAGRAM_ACCESS_TOKEN ? ["INSTAGRAM_ACCESS_TOKEN"] : []),
        ...(!process.env.INSTAGRAM_USER_ID ? ["INSTAGRAM_USER_ID"] : []),
      ],
    },
    facebook: {
      configured: !!(process.env.FACEBOOK_PAGE_ACCESS_TOKEN && process.env.FACEBOOK_PAGE_ID),
      missing: [
        ...(!process.env.FACEBOOK_PAGE_ACCESS_TOKEN ? ["FACEBOOK_PAGE_ACCESS_TOKEN"] : []),
        ...(!process.env.FACEBOOK_PAGE_ID ? ["FACEBOOK_PAGE_ID"] : []),
      ],
    },
  };
}
