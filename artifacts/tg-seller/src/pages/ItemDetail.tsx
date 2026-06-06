import { useParams, useLocation, Link } from "wouter";
import { motion } from "framer-motion";
import {
  useGetItem,
  useUpdateItem,
  useDeleteItem,
  useGetItemMetrics,
  useRefreshItemMetrics,
} from "@workspace/api-client-react";
import {
  getGetItemQueryKey,
  getListItemsQueryKey,
  getGetItemMetricsQueryKey,
  getGetStatsSummaryQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Pencil,
  Trash2,
  Share2,
  Package,
  Eye,
  Heart,
  RefreshCw,
  MapPin,
  Tag,
} from "lucide-react";
import { ITEM_STATUSES, PLATFORMS, type PlatformKey } from "@/lib/constants";
import { formatPrice, formatDate } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

const statusColors: Record<string, string> = {
  "on-sale": "bg-blue-50 text-blue-700 border-blue-200",
  "sold": "bg-orange-50 text-orange-700 border-orange-200",
  "finished": "bg-green-50 text-green-700 border-green-200",
};

const platformBgColors: Record<string, string> = {
  avito: "bg-yellow-400",
  artmajeur: "bg-purple-500",
  vk: "bg-blue-500",
  telegram: "bg-sky-500",
  instagram: "bg-gradient-to-br from-purple-500 to-pink-500",
  facebook: "bg-indigo-600",
};

type Status = "on-sale" | "sold" | "finished";

const STATUS_FLOW: Record<Status, { next: Status; label: string; color: string }> = {
  "on-sale": { next: "sold", label: "Отметить как «Продано»", color: "bg-orange-500" },
  "sold": { next: "finished", label: "Деньги получены", color: "bg-green-600" },
  "finished": { next: "finished", label: "Деньги уже получены", color: "bg-green-600" },
};

export default function ItemDetail() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: item, isLoading } = useGetItem(id, {
    query: { queryKey: getGetItemQueryKey(id) },
  });
  const { data: metrics = [] } = useGetItemMetrics(id, {
    query: { queryKey: getGetItemMetricsQueryKey(id) },
  });
  const updateItem = useUpdateItem();
  const deleteItem = useDeleteItem();
  const refreshMetrics = useRefreshItemMetrics();

  const handleStatusChange = async (newStatus: Status) => {
    if (!item) return;
    if (item.status === "finished") return;
    await updateItem.mutateAsync({ id, data: { status: newStatus } });
    queryClient.invalidateQueries({ queryKey: getGetItemQueryKey(id) });
    queryClient.invalidateQueries({ queryKey: getListItemsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetStatsSummaryQueryKey() });
    toast({ description: "Статус обновлён" });
  };

  const handleDelete = async () => {
    if (!confirm("Удалить этот товар? Это действие нельзя отменить.")) return;
    await deleteItem.mutateAsync({ id });
    queryClient.invalidateQueries({ queryKey: getListItemsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetStatsSummaryQueryKey() });
    navigate("/catalog");
    toast({ description: "Товар удалён" });
  };

  const handleRefreshMetrics = async () => {
    await refreshMetrics.mutateAsync({ id });
    queryClient.invalidateQueries({ queryKey: getGetItemMetricsQueryKey(id) });
    toast({ description: "Статистика обновлена" });
  };

  if (isLoading || !item) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const currentStatus = item.status as Status;
  const flow = STATUS_FLOW[currentStatus];
  const listings = (item as { listings?: { id: string; platform: string; url: string | null; active: boolean; createdAt: string }[] }).listings ?? [];
  const activeListings = listings.filter((l) => l.active);

  return (
    <div className="pb-10">
      <div className="sticky top-0 z-20 bg-background/95 backdrop-blur-md">
        <div className="pt-12 pb-3 px-4 flex items-center gap-3">
          <button
            onClick={() => navigate("/catalog")}
            className="w-10 h-10 rounded-2xl bg-secondary flex items-center justify-center active:scale-90 transition-transform"
          >
            <ArrowLeft size={18} className="text-foreground" />
          </button>
          <h1 className="text-lg font-bold text-foreground flex-1 truncate">{item.name}</h1>
          <Link href={`/catalog/${id}/edit`}>
            <button className="w-10 h-10 rounded-2xl bg-secondary flex items-center justify-center active:scale-90 transition-transform">
              <Pencil size={16} className="text-foreground" />
            </button>
          </Link>
          <button
            onClick={handleDelete}
            className="w-10 h-10 rounded-2xl bg-red-50 flex items-center justify-center active:scale-90 transition-transform"
          >
            <Trash2 size={16} className="text-red-500" />
          </button>
        </div>
      </div>

      <div className="px-4 space-y-4">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.05 }}>
          {item.imageUrl ? (
            <img
              src={item.imageUrl}
              alt={item.name}
              className="w-full aspect-[4/3] rounded-2xl object-cover"
            />
          ) : (
            <div className="w-full aspect-[4/3] rounded-2xl bg-secondary flex items-center justify-center">
              <Package size={48} className="text-muted-foreground" />
            </div>
          )}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white rounded-2xl border border-border p-4 shadow-sm"
        >
          <div className="flex items-start justify-between gap-3 mb-3">
            <div>
              <h2 className="text-xl font-bold text-foreground">{item.name}</h2>
              <p className="text-sm text-muted-foreground mt-0.5">{item.categoryName}</p>
            </div>
            <p className="text-2xl font-bold text-primary flex-shrink-0">{formatPrice(item.price)}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <span className={`text-xs px-3 py-1.5 rounded-full border font-semibold ${statusColors[currentStatus]}`}>
              {ITEM_STATUSES[currentStatus]}
            </span>
            {item.gallery && (
              <span className="text-xs px-3 py-1.5 rounded-full bg-secondary text-muted-foreground flex items-center gap-1">
                <MapPin size={10} /> {item.gallery}
              </span>
            )}
          </div>
          <p className="text-xs text-muted-foreground mt-3">
            Добавлен {formatDate(item.createdAt)}
          </p>
        </motion.div>

        {currentStatus !== "finished" && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="grid grid-cols-2 gap-3"
          >
            <Link href={`/publish/${id}`}>
              <button className="w-full py-3.5 rounded-2xl bg-primary text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-md shadow-primary/25 active:scale-[0.98] transition-transform">
                <Share2 size={16} />
                Опубликовать
              </button>
            </Link>
            <button
              onClick={() => handleStatusChange(flow.next)}
              disabled={currentStatus === "finished" || updateItem.isPending}
              className={`w-full py-3.5 rounded-2xl text-white font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform disabled:opacity-50 ${flow.color}`}
            >
              <Tag size={16} />
              {currentStatus === "on-sale" ? "Продано" : "Получено"}
            </button>
          </motion.div>
        )}

        {activeListings.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white rounded-2xl border border-border p-4 shadow-sm"
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-foreground">Опубликован на</h3>
              <button
                onClick={handleRefreshMetrics}
                disabled={refreshMetrics.isPending}
                className="flex items-center gap-1 text-xs text-primary font-semibold active:scale-95 transition-transform"
              >
                <RefreshCw size={12} className={refreshMetrics.isPending ? "animate-spin" : ""} />
                Обновить
              </button>
            </div>
            <div className="space-y-3">
              {activeListings.map((listing) => {
                const m = metrics.find((x) => x.listingId === listing.id);
                return (
                  <div key={listing.id} className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 ${platformBgColors[listing.platform] ?? "bg-secondary"}`}>
                      <span className="text-white text-xs font-bold">
                        {PLATFORMS[listing.platform as PlatformKey]?.charAt(0) ?? "?"}
                      </span>
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-foreground">
                        {PLATFORMS[listing.platform as PlatformKey] ?? listing.platform}
                      </p>
                      {listing.url && (
                        <a href={listing.url} target="_blank" rel="noopener noreferrer" className="text-xs text-primary">
                          Открыть объявление
                        </a>
                      )}
                    </div>
                    {m && (
                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1"><Eye size={11} /> {m.views}</span>
                        <span className="flex items-center gap-1"><Heart size={11} /> {m.likes}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}

        {metrics.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
            className="grid grid-cols-2 gap-3"
          >
            <div className="bg-white rounded-2xl border border-border p-4 text-center shadow-sm">
              <Eye size={20} className="text-muted-foreground mx-auto mb-2" />
              <p className="text-2xl font-bold text-foreground">
                {metrics.reduce((s, m) => s + m.views, 0)}
              </p>
              <p className="text-xs text-muted-foreground">Просмотров</p>
            </div>
            <div className="bg-white rounded-2xl border border-border p-4 text-center shadow-sm">
              <Heart size={20} className="text-red-400 mx-auto mb-2" />
              <p className="text-2xl font-bold text-foreground">
                {metrics.reduce((s, m) => s + m.likes, 0)}
              </p>
              <p className="text-xs text-muted-foreground">Лайков</p>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
