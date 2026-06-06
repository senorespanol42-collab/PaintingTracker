export type Platform = 'avito' | 'artmajeur' | 'vk' | 'telegram' | 'instagram' | 'facebook';
export type ItemStatus = 'on-sale' | 'sold' | 'finished';

export const PLATFORM_LABELS: Record<Platform, string> = {
  avito: 'Авито',
  artmajeur: 'АртМажер',
  vk: 'ВКонтакте',
  telegram: 'Telegram',
  instagram: 'Инстаграм',
  facebook: 'Фейсбук',
};

export const ALL_PLATFORMS: Platform[] = ['avito', 'artmajeur', 'vk', 'telegram', 'instagram', 'facebook'];

export const STATUS_LABELS: Record<ItemStatus, string> = {
  'on-sale': 'В продаже',
  'sold': 'Продано',
  'finished': 'Завершено',
};

export const STATUS_COLORS: Record<ItemStatus, string> = {
  'on-sale': 'bg-blue-100 text-blue-800',
  'sold': 'bg-amber-100 text-amber-800',
  'finished': 'bg-green-100 text-green-800',
};

export const PLATFORM_COLORS: Record<Platform, string> = {
  avito: 'bg-emerald-100 text-emerald-800',
  artmajeur: 'bg-purple-100 text-purple-800',
  vk: 'bg-blue-100 text-blue-700',
  telegram: 'bg-sky-100 text-sky-800',
  instagram: 'bg-pink-100 text-pink-800',
  facebook: 'bg-indigo-100 text-indigo-800',
};
