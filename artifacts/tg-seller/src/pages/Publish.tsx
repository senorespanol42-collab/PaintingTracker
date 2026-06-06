import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { motion } from "framer-motion";
import { useGetItem, usePublishItem } from "@workspace/api-client-react";
import {
  getGetItemQueryKey,
  getListItemsQueryKey,
  getGetStatsSummaryQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Check, Share2, Package, Loader2 } from "lucide-react";
import { PLATFORMS, type PlatformKey } from "@/lib/constants";
import { formatPrice } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

const platformDescriptions: Record<string, string> = {
  avito: "Крупнейшая российская площадка объявлений",
  artmajeur: "Международная платформа для произведений искусства",
  vk: "Социальная сеть ВКонтакте — рынок товаров",
  telegram: "Публикация в Telegram-каналах и боты",
  instagram: "Instagram — продажи через посты и stories",
  facebook: "Facebook Marketplace и группы",
};

const platformColors: Record<string, string> = {
  avito: "from-yellow-400 to-yellow-500",
  artmajeur: "from-purple-500 to-purple-600",
  vk: "from-blue-500 to-blue-600",
  telegram: "from-sky-400 to-sky-500",
  instagram: "from-purple-500 to-pink-500",
  facebook: "from-indigo-500 to-indigo-600",
};

export default function Publish() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: item, isLoading } = useGetItem(id, {
    query: { queryKey: getGetItemQueryKey(id) },
  });
  const publishItem = usePublishItem();

  const allowedPlatforms = (item?.allowedPlatforms ?? []) as PlatformKey[];
  const [selected, setSelected] = useState<PlatformKey[]>([]);
  const [results, setResults] = useState<{ platform: string; success: boolean; error: string | null | undefined }[] | null>(null);
  const [publishing, setPublishing] = useState(false);

  const toggle = (p: PlatformKey) => {
    setSelected((prev) =>
      prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]
    );
  };

  const selectAll = () => {
    setSelected(allowedPlatforms);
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
      setResults(res as { platform: string; success: boolean; error: string | null | undefined }[]);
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
              className={`bg-white rounded-2xl border p-4 shadow-sm flex items-center gap-3 ${
                r.success ? "border-green-200" : "border-red-200"
              }`}
            >
              <div className={`w-10 h-10 rounded-xl bg-gradient-to-br flex items-center justify-center ${platformColors[r.platform] ?? "from-secondary to-secondary"}`}>
                <span className="text-white font-bold text-sm">
                  {PLATFORMS[r.platform as PlatformKey]?.charAt(0)}
                </span>
              </div>
              <div className="flex-1">
                <p className="font-semibold text-sm text-foreground">
                  {PLATFORMS[r.platform as PlatformKey] ?? r.platform}
                </p>
                <p className={`text-xs ${r.success ? "text-green-600" : "text-red-500"}`}>
                  {r.success ? "Успешно опубликовано" : r.error ?? "Ошибка публикации"}
                </p>
              </div>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${r.success ? "bg-green-100" : "bg-red-100"}`}>
                {r.success ? <Check size={16} className="text-green-600" /> : <span className="text-red-500 text-sm">!</span>}
              </div>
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

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08 }}
        >
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-semibold text-foreground">Выберите платформы</h2>
            {allowedPlatforms.length > 1 && (
              <button
                onClick={selectAll}
                className="text-primary text-sm font-semibold active:scale-95 transition-transform"
              >
                Все {allowedPlatforms.length}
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
                return (
                  <motion.button
                    key={platform}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.06 + 0.1 }}
                    onClick={() => toggle(platform)}
                    className={`w-full bg-white rounded-2xl border p-4 shadow-sm flex items-center gap-3 active:scale-[0.99] transition-all text-left ${
                      isSelected ? "border-primary ring-1 ring-primary/20" : "border-border"
                    }`}
                  >
                    <div className={`w-12 h-12 rounded-xl bg-gradient-to-br flex items-center justify-center flex-shrink-0 ${platformColors[platform] ?? "from-secondary to-secondary"}`}>
                      <span className="text-white font-bold text-base">
                        {PLATFORMS[platform]?.charAt(0)}
                      </span>
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-foreground">{PLATFORMS[platform]}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {platformDescriptions[platform]}
                      </p>
                    </div>
                    <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all ${
                      isSelected ? "bg-primary border-primary" : "border-muted-foreground/30"
                    }`}>
                      {isSelected && <Check size={13} className="text-white" />}
                    </div>
                  </motion.button>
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
                    : "Опубликовать везде"}
                </>
              )}
            </button>
          </motion.div>
        )}
      </div>
    </div>
  );
}
