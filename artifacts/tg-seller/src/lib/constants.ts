export const PLATFORMS = {
  avito: "Avito",
  artmajeur: "ArtMajeur",
  vk: "ВКонтакте",
  telegram: "Telegram",
  instagram: "Instagram",
  facebook: "Facebook",
} as const;

export const ITEM_STATUSES = {
  "on-sale": "В продаже",
  sold: "Продано",
  finished: "Деньги получены",
} as const;

export type PlatformKey = keyof typeof PLATFORMS;
export type ItemStatusKey = keyof typeof ITEM_STATUSES;
