import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { ArrowLeft, Pencil, Trash2, Send, RefreshCw, ExternalLink } from "lucide-react";
import {
  useGetItem,
  useUpdateItem,
  useDeleteItem,
  useGetItemMetrics,
  useRefreshItemMetrics,
  getGetItemQueryKey,
  getListItemsQueryKey,
  getGetItemMetricsQueryKey,
  getGetStatsSummaryQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { StatusBadge } from "@/components/StatusBadge";
import { PlatformBadge } from "@/components/PlatformBadge";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { STATUS_LABELS, type ItemStatus } from "@/lib/constants";

function MetricCard({ platform, views, likes, fetchedAt }: { platform: string; views: number; likes: number; fetchedAt?: string | null }) {
  return (
    <div className="bg-secondary/50 rounded-lg p-3 flex items-center gap-3">
      <PlatformBadge platform={platform} />
      <div className="flex gap-4 ml-auto text-sm">
        <div className="text-center">
          <p className="font-bold text-foreground">{views.toLocaleString("ru-RU")}</p>
          <p className="text-[10px] text-muted-foreground">просмотры</p>
        </div>
        <div className="text-center">
          <p className="font-bold text-foreground">{likes.toLocaleString("ru-RU")}</p>
          <p className="text-[10px] text-muted-foreground">лайки</p>
        </div>
      </div>
    </div>
  );
}

export default function ItemDetailScreen() {
  const params = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showFinishConfirm, setShowFinishConfirm] = useState(false);
  const [pendingStatus, setPendingStatus] = useState<ItemStatus | null>(null);

  const { data: item, isLoading } = useGetItem(params.id, {
    query: { enabled: !!params.id, queryKey: getGetItemQueryKey(params.id) },
  });
  const { data: metrics, isLoading: loadingMetrics } = useGetItemMetrics(params.id, {
    query: { enabled: !!params.id, queryKey: getGetItemMetricsQueryKey(params.id) },
  });

  const updateItem = useUpdateItem({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetItemQueryKey(params.id) });
        queryClient.invalidateQueries({ queryKey: getListItemsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetStatsSummaryQueryKey() });
        toast({ title: "Статус обновлён" });
      },
      onError: () => toast({ title: "Ошибка при обновлении статуса", variant: "destructive" }),
    },
  });

  const deleteItem = useDeleteItem({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListItemsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetStatsSummaryQueryKey() });
        toast({ title: "Работа удалена" });
        navigate("/");
      },
      onError: () => toast({ title: "Ошибка при удалении работы", variant: "destructive" }),
    },
  });

  const refreshMetrics = useRefreshItemMetrics({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetItemMetricsQueryKey(params.id) });
        toast({ title: "Метрики обновлены" });
      },
      onError: () => toast({ title: "Ошибка при обновлении метрик", variant: "destructive" }),
    },
  });

  const handleStatusChange = (newStatus: ItemStatus) => {
    if (newStatus === "finished") {
      setPendingStatus(newStatus);
      setShowFinishConfirm(true);
    } else {
      updateItem.mutate({ id: params.id, data: { status: newStatus } });
    }
  };

  if (isLoading || !item) {
    return (
      <div className="p-4 space-y-4">
        <Skeleton className="h-48 w-full rounded-xl" />
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-6 w-1/3" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  const STATUSES: ItemStatus[] = ["on-sale", "sold", "finished"];
  const isFinished = item.status === "finished";

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-border bg-card">
        <button data-testid="button-back" onClick={() => navigate("/")} className="p-1">
          <ArrowLeft size={20} />
        </button>
        <h1 className="font-semibold text-base flex-1 truncate">{item.name}</h1>
        <button
          data-testid="button-edit-item"
          onClick={() => navigate(`/items/${params.id}/edit`)}
          className="p-2 rounded-lg hover:bg-secondary transition-colors"
        >
          <Pencil size={17} />
        </button>
        <button
          data-testid="button-delete-item"
          onClick={() => setShowDeleteConfirm(true)}
          className="p-2 rounded-lg hover:bg-destructive/10 text-destructive transition-colors"
        >
          <Trash2 size={17} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto pb-20">
        {/* Image */}
        {item.imageUrl && (
          <div className="aspect-video w-full overflow-hidden">
            <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" data-testid="img-item-detail" />
          </div>
        )}

        <div className="p-4 space-y-4">
          {/* Name & price */}
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-bold text-xl text-foreground" data-testid="text-item-name">{item.name}</h2>
              <StatusBadge status={item.status} />
            </div>
            <p className="text-2xl font-bold text-primary mt-1" data-testid="text-item-price">
              {Number(item.price).toLocaleString("ru-RU")} ₽
            </p>
            <p className="text-sm text-muted-foreground">{item.categoryName}</p>
            {item.gallery && (
              <p className="text-sm text-muted-foreground mt-0.5">{item.gallery}</p>
            )}
          </div>

          {/* Status selector */}
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Статус</p>
            <div className="flex gap-2 flex-wrap">
              {STATUSES.map((s) => (
                <button
                  key={s}
                  data-testid={`button-status-${s}`}
                  disabled={isFinished || updateItem.isPending}
                  onClick={() => handleStatusChange(s)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors disabled:opacity-50
                    ${item.status === s
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
                    }`}
                >
                  {STATUS_LABELS[s]}
                </button>
              ))}
            </div>
            {isFinished && (
              <p className="text-xs text-muted-foreground mt-2">Статус «Завершено» нельзя изменить</p>
            )}
          </div>

          {/* Publish button */}
          <Button
            data-testid="button-publish-item"
            className="w-full"
            onClick={() => navigate(`/items/${params.id}/publish`)}
          >
            <Send size={16} className="mr-2" />
            Опубликовать
          </Button>

          {/* Listings */}
          {item.listings && item.listings.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Размещения</p>
              <div className="space-y-2">
                {item.listings.map((listing) => (
                  <div key={listing.id} className="flex items-center gap-2 p-2.5 bg-secondary/40 rounded-lg">
                    <PlatformBadge platform={listing.platform} />
                    {listing.url && (
                      <a href={listing.url} target="_blank" rel="noreferrer" className="ml-auto">
                        <ExternalLink size={14} className="text-muted-foreground" />
                      </a>
                    )}
                    <span className={`ml-auto text-xs ${listing.active ? "text-green-600" : "text-muted-foreground"}`}>
                      {listing.active ? "Активно" : "Неактивно"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Metrics */}
          {item.listings && item.listings.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Метрики</p>
                <button
                  data-testid="button-refresh-metrics"
                  onClick={() => refreshMetrics.mutate({ id: params.id })}
                  disabled={refreshMetrics.isPending}
                  className="flex items-center gap-1 text-xs text-primary font-medium disabled:opacity-50"
                >
                  <RefreshCw size={12} className={refreshMetrics.isPending ? "animate-spin" : ""} />
                  Обновить
                </button>
              </div>
              {loadingMetrics ? (
                <Skeleton className="h-12 w-full rounded-lg" />
              ) : metrics && metrics.length > 0 ? (
                <div className="space-y-2">
                  {metrics.map((m) => (
                    <MetricCard
                      key={m.platform}
                      platform={m.platform}
                      views={m.views}
                      likes={m.likes}
                      fetchedAt={m.fetchedAt}
                    />
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">Данные пока не получены</p>
              )}
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={showDeleteConfirm}
        onOpenChange={setShowDeleteConfirm}
        title="Удалить работу?"
        description={`Работа «${item.name}» и все её размещения будут безвозвратно удалены.`}
        confirmLabel="Удалить"
        destructive
        onConfirm={() => deleteItem.mutate({ id: params.id })}
      />

      <ConfirmDialog
        open={showFinishConfirm}
        onOpenChange={setShowFinishConfirm}
        title="Подтвердить получение оплаты?"
        description="Статус «Завершено» будет установлен навсегда. Подтвердите, что оплата получена."
        confirmLabel="Да, оплата получена"
        onConfirm={() => {
          if (pendingStatus) {
            updateItem.mutate({ id: params.id, data: { status: pendingStatus } });
          }
          setShowFinishConfirm(false);
          setPendingStatus(null);
        }}
      />
    </div>
  );
}
