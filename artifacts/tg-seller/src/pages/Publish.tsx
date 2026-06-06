import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { useGetItem, usePublishItem } from "@workspace/api-client-react";
import {
  getGetItemQueryKey,
  getListItemsQueryKey,
  getGetStatsSummaryQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient, useQuery } from "@tanstack/react-query";
import { ArrowLeft, Check, Share2, Package, Loader2, AlertCircle, ExternalLink, Settings, X, Copy, CheckCheck } from "lucide-react";
import { PLATFORMS, type PlatformKey } from "@/lib/constants";
import { formatPrice } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

const platformColors: Record<string, string> = {
  avito: "from-yellow-400 to-yellow-500",
  artmajeur: "from-purple-500 to-purple-600",
  vk: "from-blue-500 to-blue-600",
  telegram: "from-sky-400 to-sky-500",
  instagram: "from-purple-500 to-pink-500",
  facebook: "from-indigo-500 to-indigo-600",
};

const platformSetupInfo: Record<string, { title: string; steps: string[]; envVars: string[]; helpUrl: string }> = {
  telegram: {
    title: "Telegram Bot API",
    steps: [
      "Создайте бота через @BotFather в Telegram",
      "Скопируйте токен бота (выглядит как 123456:ABC-DEF...)",
      "Добавьте бота администратором вашего канала",
      "Узнайте ID канала (например, @mychannel или -1001234567890)",
    ],
    envVars: ["TELEGRAM_BOT_TOKEN", "TELEGRAM_CHANNEL_ID"],
    helpUrl: "https://core.telegram.org/bots#how-do-i-create-a-bot",
  },
  vk: {
    title: "ВКонтакте API",
    steps: [
      "Зайдите на vk.com/dev → Мои приложения → Создать приложение",
      "Выберите тип «Standalone-приложение»",
      "Получите сервисный ключ доступа в настройках приложения",
      "Узнайте числовой ID вашей группы (без минуса)",
    ],
    envVars: ["VK_ACCESS_TOKEN", "VK_GROUP_ID"],
    helpUrl: "https://dev.vk.com/api/access-token/getting-started",
  },
  avito: {
    title: "Avito Dealer API",
    steps: [
      "Зарегистрируйтесь как профессиональный продавец на Avito",
      "Зайдите в avito.ru/profile/api и создайте приложение",
      "Скопируйте Client ID и Client Secret",
      "Узнайте ваш числовой User ID через API: GET /core/v1/accounts/self",
    ],
    envVars: ["AVITO_CLIENT_ID", "AVITO_CLIENT_SECRET", "AVITO_USER_ID"],
    helpUrl: "https://developers.avito.ru/api-catalog/auth/documentation",
  },
  artmajeur: {
    title: "ArtMajeur API",
    steps: [
      "Зарегистрируйтесь на artmajeur.com как художник",
      "Войдите в профиль → Настройки → API",
      "Сгенерируйте API Key",
      "Узнайте ваш числовой Artist ID из URL профиля",
    ],
    envVars: ["ARTMAJEUR_USERNAME", "ARTMAJEUR_API_KEY", "ARTMAJEUR_ARTIST_ID"],
    helpUrl: "https://www.artmajeur.com/api",
  },
  instagram: {
    title: "Instagram Graph API",
    steps: [
      "Переключите Instagram на бизнес-аккаунт",
      "Свяжите его со страницей Facebook",
      "Создайте Facebook App на developers.facebook.com",
      "Получите долгосрочный токен через Graph API Explorer",
      "Узнайте Instagram User ID: GET /me?fields=id&access_token=...",
    ],
    envVars: ["INSTAGRAM_ACCESS_TOKEN", "INSTAGRAM_USER_ID"],
    helpUrl: "https://developers.facebook.com/docs/instagram-api/getting-started",
  },
  facebook: {
    title: "Facebook Pages API",
    steps: [
      "Создайте Facebook App на developers.facebook.com",
      "Добавьте продукт «Facebook Login»",
      "Получите Page Access Token для вашей страницы",
      "Узнайте Page ID из настроек страницы Facebook",
    ],
    envVars: ["FACEBOOK_PAGE_ACCESS_TOKEN", "FACEBOOK_PAGE_ID"],
    helpUrl: "https://developers.facebook.com/docs/pages/access-tokens",
  },
};

interface PlatformStatus {
  configured: boolean;
  missing: string[];
}

function usePlatformStatus() {
  return useQuery<Record<string, PlatformStatus>>({
    queryKey: ["platform-status"],
    queryFn: async () => {
      const r = await fetch("/api/platform-status");
      if (!r.ok) throw new Error("Failed to fetch platform status");
      return r.json();
    },
    staleTime: 60_000,
  });
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button
      onClick={handleCopy}
      className="inline-flex items-center gap-1 text-primary text-xs font-semibold active:scale-95 transition-transform"
    >
      {copied ? <CheckCheck size={12} className="text-green-500" /> : <Copy size={12} />}
      {copied ? "Скопировано" : "Копировать"}
    </button>
  );
}

function SetupSheet({ platform, onClose }: { platform: PlatformKey; onClose: () => void }) {
  const info = platformSetupInfo[platform];
  if (!info) return null;
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-black/40 flex items-end"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", damping: 30, stiffness: 300 }}
        className="bg-background rounded-t-3xl w-full max-h-[85vh] overflow-y-auto p-5 pb-10"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl bg-gradient-to-br flex items-center justify-center ${platformColors[platform] ?? "from-secondary to-secondary"}`}>
              <span className="text-white font-bold text-base">{PLATFORMS[platform]?.charAt(0)}</span>
            </div>
            <div>
              <h2 className="font-bold text-foreground text-base">{PLATFORMS[platform]}</h2>
              <p className="text-xs text-muted-foreground">{info.title}</p>
            </div>
          </div>
          <button onClick={onClose} className="w-9 h-9 rounded-full bg-secondary flex items-center justify-center active:scale-90 transition-transform">
            <X size={16} />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-foreground mb-2">Шаги настройки</h3>
            <ol className="space-y-2">
              {info.steps.map((step, i) => (
                <li key={i} className="flex gap-3 text-sm text-muted-foreground">
                  <span className="w-5 h-5 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center flex-shrink-0 mt-0.5">{i + 1}</span>
                  {step}
                </li>
              ))}
            </ol>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-foreground mb-2">Переменные окружения</h3>
            <p className="text-xs text-muted-foreground mb-2">Добавьте в Secrets вашего Replit проекта:</p>
            <div className="space-y-2">
              {info.envVars.map((v) => (
                <div key={v} className="bg-secondary rounded-xl px-3 py-2.5 flex items-center justify-between">
                  <code className="text-xs font-mono text-foreground">{v}</code>
                  <CopyButton text={v} />
                </div>
              ))}
            </div>
          </div>

          <a
            href={info.helpUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 w-full border border-border rounded-2xl py-3 text-sm font-semibold text-foreground active:scale-[0.98] transition-transform"
          >
            <ExternalLink size={15} />
            Открыть документацию
          </a>
        </div>
      </motion.div>
    </motion.div>
  );
}

export default function Publish() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: item, isLoading } = useGetItem(id, {
    query: { queryKey: getGetItemQueryKey(id) },
  });
  const { data: platformStatus, isLoading: statusLoading } = usePlatformStatus();
  const publishItem = usePublishItem();

  const allowedPlatforms = (item?.allowedPlatforms ?? []) as PlatformKey[];
  const [selected, setSelected] = useState<PlatformKey[]>([]);
  const [results, setResults] = useState<{ platform: string; success: boolean; url: string | null; error: string | null | undefined }[] | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [setupPlatform, setSetupPlatform] = useState<PlatformKey | null>(null);

  const toggle = (p: PlatformKey) => {
    setSelected((prev) =>
      prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]
    );
  };

  const selectAll = () => {
    setSelected(allowedPlatforms.filter((p) => platformStatus?.[p]?.configured));
  };

  const handlePublish = async () => {
    if (selected.length === 0) {
      toast({ description: "Выберите хотя бы одну платформу", variant: "destructive" });
      return;
    }
    setPublishing(true);
    try {
      const res = await publishItem.mutateAsync({
        id,
        data: { platforms: selected },
      });
      setResults(res as { platform: string; success: boolean; url: string | null; error: string | null | undefined }[]);
      queryClient.invalidateQueries({ queryKey: getGetItemQueryKey(id) });
      queryClient.invalidateQueries({ queryKey: getListItemsQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetStatsSummaryQueryKey() });
      const successCount = (res as { success: boolean }[]).filter((r) => r.success).length;
      toast({ description: `Опубликовано на ${successCount} из ${selected.length} платформах` });
    } finally {
      setPublishing(false);
    }
  };

  if (isLoading || !item) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const configuredCount = allowedPlatforms.filter((p) => platformStatus?.[p]?.configured).length;

  if (results) {
    return (
      <div className="pb-10">
        <div className="sticky top-0 z-20 bg-background/95 backdrop-blur-md pt-12 pb-3 px-4 flex items-center gap-3">
          <button
            onClick={() => navigate(`/catalog/${id}`)}
            className="w-10 h-10 rounded-2xl bg-secondary flex items-center justify-center active:scale-90 transition-transform"
          >
            <ArrowLeft size={18} />
          </button>
          <h1 className="text-lg font-bold text-foreground">Результаты публикации</h1>
        </div>
        <div className="px-4 space-y-3">
          {results.map((r, i) => (
            <motion.div
              key={r.platform}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.08 }}
              className={`bg-white rounded-2xl border p-4 shadow-sm ${r.success ? "border-green-200" : "border-red-200"}`}
            >
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl bg-gradient-to-br flex items-center justify-center flex-shrink-0 ${platformColors[r.platform] ?? "from-secondary to-secondary"}`}>
                  <span className="text-white font-bold text-sm">
                    {PLATFORMS[r.platform as PlatformKey]?.charAt(0)}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm text-foreground">
                    {PLATFORMS[r.platform as PlatformKey] ?? r.platform}
                  </p>
                  <p className={`text-xs ${r.success ? "text-green-600" : "text-red-500"} leading-snug`}>
                    {r.success ? "Успешно опубликовано" : r.error ?? "Ошибка публикации"}
                  </p>
                </div>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${r.success ? "bg-green-100" : "bg-red-100"}`}>
                  {r.success ? <Check size={16} className="text-green-600" /> : <AlertCircle size={15} className="text-red-500" />}
                </div>
              </div>
              {r.success && r.url && (
                <a
                  href={r.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2.5 flex items-center gap-1.5 text-primary text-xs font-semibold active:opacity-70"
                >
                  <ExternalLink size={12} />
                  Открыть объявление
                </a>
              )}
              {!r.success && (
                <button
                  onClick={() => { setResults(null); setSetupPlatform(r.platform as PlatformKey); }}
                  className="mt-2 flex items-center gap-1.5 text-muted-foreground text-xs font-medium active:opacity-70"
                >
                  <Settings size={12} />
                  Настроить {PLATFORMS[r.platform as PlatformKey]}
                </button>
              )}
            </motion.div>
          ))}
          <motion.button
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: results.length * 0.08 + 0.1 }}
            onClick={() => navigate(`/catalog/${id}`)}
            className="w-full bg-primary text-white rounded-2xl py-4 font-bold text-base shadow-md shadow-primary/25 active:scale-[0.98] transition-transform"
          >
            Вернуться к товару
          </motion.button>
        </div>
        <AnimatePresence>
          {setupPlatform && (
            <SetupSheet platform={setupPlatform} onClose={() => setSetupPlatform(null)} />
          )}
        </AnimatePresence>
      </div>
    );
  }

  return (
    <div className="pb-10">
      <div className="sticky top-0 z-20 bg-background/95 backdrop-blur-md pt-12 pb-3 px-4 flex items-center gap-3">
        <button
          onClick={() => navigate(`/catalog/${id}`)}
          className="w-10 h-10 rounded-2xl bg-secondary flex items-center justify-center active:scale-90 transition-transform"
        >
          <ArrowLeft size={18} />
        </button>
        <h1 className="text-lg font-bold text-foreground">Публикация</h1>
      </div>

      <div className="px-4 space-y-4">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl border border-border p-4 shadow-sm flex items-center gap-3"
        >
          {item.imageUrl ? (
            <img src={item.imageUrl} alt={item.name} className="w-16 h-16 rounded-xl object-cover" />
          ) : (
            <div className="w-16 h-16 rounded-xl bg-secondary flex items-center justify-center">
              <Package size={24} className="text-muted-foreground" />
            </div>
          )}
          <div>
            <p className="font-bold text-foreground">{item.name}</p>
            <p className="text-sm text-muted-foreground">{item.categoryName}</p>
            <p className="text-primary font-bold text-sm mt-0.5">{formatPrice(item.price)}</p>
          </div>
        </motion.div>

        {!statusLoading && platformStatus && configuredCount === 0 && allowedPlatforms.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex gap-3"
          >
            <AlertCircle size={18} className="text-amber-500 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-amber-900">Нет настроенных платформ</p>
              <p className="text-xs text-amber-700 mt-0.5">Нажмите на платформу, чтобы узнать как её подключить.</p>
            </div>
          </motion.div>
        )}

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08 }}
        >
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-semibold text-foreground">Выберите платформы</h2>
            {configuredCount > 1 && (
              <button
                onClick={selectAll}
                className="text-primary text-sm font-semibold active:scale-95 transition-transform"
              >
                Все {configuredCount} готовых
              </button>
            )}
          </div>

          {allowedPlatforms.length === 0 ? (
            <div className="bg-white rounded-2xl border border-border p-6 text-center shadow-sm">
              <p className="text-sm text-muted-foreground">
                Для этой категории не выбраны платформы.{" "}
                <a href="/categories" className="text-primary font-semibold">Настроить категорию</a>
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {allowedPlatforms.map((platform, idx) => {
                const isSelected = selected.includes(platform);
                const status = platformStatus?.[platform];
                const configured = status?.configured ?? false;
                const missing = status?.missing ?? [];
                return (
                  <motion.div
                    key={platform}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.06 + 0.1 }}
                  >
                    <button
                      onClick={() => configured ? toggle(platform) : setSetupPlatform(platform)}
                      className={`w-full bg-white rounded-2xl border p-4 shadow-sm flex items-center gap-3 active:scale-[0.99] transition-all text-left ${
                        isSelected ? "border-primary ring-1 ring-primary/20" :
                        configured ? "border-border" : "border-border opacity-80"
                      }`}
                    >
                      <div className={`w-12 h-12 rounded-xl bg-gradient-to-br flex items-center justify-center flex-shrink-0 ${platformColors[platform] ?? "from-secondary to-secondary"}`}>
                        <span className="text-white font-bold text-base">
                          {PLATFORMS[platform]?.charAt(0)}
                        </span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-foreground">{PLATFORMS[platform]}</p>
                          {!statusLoading && (
                            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                              configured
                                ? "bg-green-100 text-green-700"
                                : "bg-amber-100 text-amber-700"
                            }`}>
                              {configured ? "Готово" : "Настроить"}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5 truncate">
                          {configured
                            ? "Нажмите, чтобы выбрать для публикации"
                            : `Нужно: ${missing.join(", ")}`}
                        </p>
                      </div>
                      {configured ? (
                        <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all ${
                          isSelected ? "bg-primary border-primary" : "border-muted-foreground/30"
                        }`}>
                          {isSelected && <Check size={13} className="text-white" />}
                        </div>
                      ) : (
                        <Settings size={16} className="text-muted-foreground flex-shrink-0" />
                      )}
                    </button>
                  </motion.div>
                );
              })}
            </div>
          )}
        </motion.div>

        {allowedPlatforms.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <button
              onClick={handlePublish}
              disabled={publishing || selected.length === 0}
              className="w-full bg-primary text-white rounded-2xl py-4 font-bold text-base shadow-md shadow-primary/25 active:scale-[0.98] transition-transform disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {publishing ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Публикуем...
                </>
              ) : (
                <>
                  <Share2 size={18} />
                  {selected.length > 0
                    ? `Опубликовать на ${selected.length} ${selected.length === 1 ? "платформе" : "платформах"}`
                    : "Выберите платформу"}
                </>
              )}
            </button>
          </motion.div>
        )}
      </div>

      <AnimatePresence>
        {setupPlatform && (
          <SetupSheet platform={setupPlatform} onClose={() => setSetupPlatform(null)} />
        )}
      </AnimatePresence>
    </div>
  );
}
