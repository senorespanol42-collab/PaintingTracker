import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { Pencil, Trash2, Send, RefreshCw, ExternalLink, ArrowLeft } from "lucide-react";
import {
  useGetItem, useUpdateItem, useDeleteItem,
  useGetItemMetrics, useRefreshItemMetrics,
  getGetItemQueryKey, getListItemsQueryKey,
  getGetItemMetricsQueryKey, getGetStatsSummaryQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { StatusBadge } from "@/components/StatusBadge";
import { PlatformBadge } from "@/components/PlatformBadge";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { STATUS_LABELS, type ItemStatus } from "@/lib/constants";

const STATUSES: ItemStatus[] = ["on-sale", "sold", "finished"];

export default function ItemDetailScreen() {
  const params = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const queryClient  = useQueryClient();
  const { toast }    = useToast();

  const [showDeleteConfirm, setShowDeleteConfirm]   = useState(false);
  const [showFinishConfirm, setShowFinishConfirm]   = useState(false);
  const [pendingStatus, setPendingStatus]           = useState<ItemStatus | null>(null);

  const { data: item, isLoading } = useGetItem(params.id, {
    query: { queryKey: getGetItemQueryKey(params.id) },
  });
  const { data: metrics, isLoading: loadingMetrics } = useGetItemMetrics(params.id, {
    query: { queryKey: getGetItemMetricsQueryKey(params.id) },
  });

  const updateItem = useUpdateItem({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetItemQueryKey(params.id) });
        queryClient.invalidateQueries({ queryKey: getListItemsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetStatsSummaryQueryKey() });
        toast({ title: "Статус обновлён" });
      },
      onError: () => toast({ title: "Ошибка при обновлении", variant: "destructive" }),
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
      onError: () => toast({ title: "Ошибка при удалении", variant: "destructive" }),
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

  const handleStatusChange = (s: ItemStatus) => {
    if (s === "finished") { setPendingStatus(s); setShowFinishConfirm(true); }
    else updateItem.mutate({ id: params.id, data: { status: s } });
  };

  if (isLoading || !item) {
    return (
      <div className="flex flex-col h-full overflow-hidden">
        <div className="h-14 flex-shrink-0" style={{ background: "hsl(var(--md-surface-2))" }} />
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <Skeleton className="aspect-video w-full rounded-2xl" />
          <Skeleton className="h-8 w-2/3 rounded-xl" />
          <Skeleton className="h-6 w-1/3 rounded-xl" />
          <Skeleton className="h-32 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  const isFinished = item.status === "finished";

  return (
    <div className="flex flex-col h-full overflow-hidden">

      {/* Top Bar */}
      <div
        className="flex-shrink-0 flex items-center gap-1 px-2 h-14"
        style={{ background: "hsl(var(--md-surface-2))" }}
      >
        <button
          data-testid="button-back"
          onClick={() => navigate("/")}
          className="w-10 h-10 flex items-center justify-center rounded-full md-ripple flex-shrink-0"
          style={{ color: "hsl(var(--md-on-surface-variant))" }}
        >
          <ArrowLeft size={22} />
        </button>
        <h1
          className="font-semibold text-lg flex-1 truncate px-1"
          style={{ color: "hsl(var(--md-on-surface))" }}
        >
          {item.name}
        </h1>
        <button
          data-testid="button-edit-item"
          onClick={() => navigate(`/items/${params.id}/edit`)}
          className="w-10 h-10 flex items-center justify-center rounded-full md-ripple"
          style={{ color: "hsl(var(--md-on-surface-variant))" }}
        >
          <Pencil size={18} />
        </button>
        <button
          data-testid="button-delete-item"
          onClick={() => setShowDeleteConfirm(true)}
          className="w-10 h-10 flex items-center justify-center rounded-full md-ripple"
          style={{ color: "hsl(var(--md-error))" }}
        >
          <Trash2 size={18} />
        </button>
      </div>
      <div className="h-px flex-shrink-0" style={{ background: "hsl(var(--md-outline-variant))" }} />

      <div className="flex-1 overflow-y-auto scrollbar-thin">
        {/* Hero image */}
        {item.imageUrl ? (
          <div className="aspect-[4/3] w-full overflow-hidden" style={{ background: "hsl(var(--md-surface-variant))" }}>
            <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" data-testid="img-item-detail" />
          </div>
        ) : (
          <div
            className="aspect-[4/3] w-full flex items-center justify-center text-5xl"
            style={{ background: "hsl(var(--md-surface-variant))" }}
          >
            🎨
          </div>
        )}

        <div className="p-4 space-y-4">

          {/* Name & price card */}
          <div
            className="rounded-3xl p-4"
            style={{ background: "hsl(var(--md-primary-container))" }}
          >
            <div className="flex items-center gap-2 mb-1">
              <StatusBadge status={item.status} size="md" />
            </div>
            <h2
              className="font-bold text-xl tracking-tight"
              data-testid="text-item-name"
              style={{ color: "hsl(var(--md-on-primary-container))" }}
            >
              {item.name}
            </h2>
            <p
              className="text-3xl font-black mt-1 tracking-tight"
              data-testid="text-item-price"
              style={{ color: "hsl(var(--md-primary))" }}
            >
              {Number(item.price).toLocaleString("ru-RU")} ₽
            </p>
            <div className="flex items-center gap-2 mt-2 text-sm" style={{ color: "hsl(var(--md-on-primary-container))" }}>
              <span>{item.categoryName}</span>
              {item.gallery && <><span>·</span><span>{item.gallery}</span></>}
            </div>
          </div>

          {/* Status selector */}
          <div>
            <p
              className="text-[10px] font-bold uppercase tracking-widest mb-2"
              style={{ color: "hsl(var(--md-on-surface-variant))" }}
            >
              Изменить статус
            </p>
            <div className="flex gap-2">
              {STATUSES.map((s) => {
                const isActive = item.status === s;
                return (
                  <button
                    key={s}
                    data-testid={`button-status-${s}`}
                    disabled={isFinished || updateItem.isPending}
                    onClick={() => handleStatusChange(s)}
                    className="flex-1 h-10 rounded-full text-xs font-semibold transition-all md-ripple disabled:opacity-40"
                    style={
                      isActive
                        ? { background: "hsl(var(--md-primary))", color: "hsl(var(--md-on-primary))" }
                        : { background: "hsl(var(--md-surface-variant))", color: "hsl(var(--md-on-surface-variant))" }
                    }
                  >
                    {STATUS_LABELS[s]}
                  </button>
                );
              })}
            </div>
            {isFinished && (
              <p className="text-xs mt-2" style={{ color: "hsl(var(--md-on-surface-variant))" }}>
                Статус «Завершено» нельзя изменить
              </p>
            )}
          </div>

          {/* Publish CTA */}
          <button
            data-testid="button-publish-item"
            className="md-btn-filled w-full h-12 text-base rounded-2xl"
            onClick={() => navigate(`/items/${params.id}/publish`)}
          >
            <Send size={18} className="mr-2" /> Опубликовать
          </button>

          {/* Listings */}
          {item.listings && item.listings.length > 0 && (
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest mb-2" style={{ color: "hsl(var(--md-on-surface-variant))" }}>
                Размещения
              </p>
              <div className="space-y-2">
                {item.listings.map((listing) => (
                  <div
                    key={listing.id}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-2xl"
                    style={{ background: "hsl(var(--md-surface-variant))" }}
                  >
                    <PlatformBadge platform={listing.platform} active={listing.active} />
                    <span className="flex-1 text-xs font-semibold" style={{ color: listing.active ? "hsl(142 56% 34%)" : "hsl(var(--md-on-surface-variant))" }}>
                      {listing.active ? "Активно" : "Неактивно"}
                    </span>
                    {listing.url && (
                      <a href={listing.url} target="_blank" rel="noreferrer" className="p-1">
                        <ExternalLink size={14} style={{ color: "hsl(var(--md-on-surface-variant))" }} />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Metrics */}
          {item.listings && item.listings.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: "hsl(var(--md-on-surface-variant))" }}>
                  Метрики
                </p>
                <button
                  data-testid="button-refresh-metrics"
                  onClick={() => refreshMetrics.mutate({ id: params.id })}
                  disabled={refreshMetrics.isPending}
                  className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full md-ripple transition-colors disabled:opacity-50"
                  style={{ background: "hsl(var(--md-primary-container))", color: "hsl(var(--md-primary))" }}
                >
                  <RefreshCw size={12} className={refreshMetrics.isPending ? "animate-spin" : ""} />
                  Обновить
                </button>
              </div>
              {loadingMetrics ? (
                <Skeleton className="h-16 w-full rounded-2xl" />
              ) : metrics && metrics.length > 0 ? (
                <div className="space-y-2">
                  {metrics.map((m) => (
                    <div
                      key={m.platform}
                      className="flex items-center gap-3 px-3 py-3 rounded-2xl"
                      style={{ background: "hsl(var(--md-surface-1))" }}
                    >
                      <PlatformBadge platform={m.platform} />
                      <div className="flex-1" />
                      <div className="text-center">
                        <p className="font-bold text-base" style={{ color: "hsl(var(--md-on-surface))" }}>{m.views.toLocaleString("ru-RU")}</p>
                        <p className="text-[9px] font-medium uppercase" style={{ color: "hsl(var(--md-on-surface-variant))" }}>просмотры</p>
                      </div>
                      <div className="w-px h-8" style={{ background: "hsl(var(--md-outline-variant))" }} />
                      <div className="text-center">
                        <p className="font-bold text-base" style={{ color: "hsl(var(--md-on-surface))" }}>{m.likes.toLocaleString("ru-RU")}</p>
                        <p className="text-[9px] font-medium uppercase" style={{ color: "hsl(var(--md-on-surface-variant))" }}>лайки</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm" style={{ color: "hsl(var(--md-on-surface-variant))" }}>Нет данных</p>
              )}
            </div>
          )}

          <div className="h-4" />
        </div>
      </div>

      <ConfirmDialog
        open={showDeleteConfirm}
        onOpenChange={setShowDeleteConfirm}
        title="Удалить работу?"
        description={`«${item.name}» и все её размещения будут удалены.`}
        confirmLabel="Удалить"
        destructive
        onConfirm={() => deleteItem.mutate({ id: params.id })}
      />
      <ConfirmDialog
        open={showFinishConfirm}
        onOpenChange={setShowFinishConfirm}
        title="Подтвердить оплату?"
        description="Статус «Завершено» установится навсегда. Подтвердите, что оплата получена."
        confirmLabel="Оплата получена"
        onConfirm={() => {
          if (pendingStatus) updateItem.mutate({ id: params.id, data: { status: pendingStatus } });
          setShowFinishConfirm(false);
          setPendingStatus(null);
        }}
      />
    </div>
  );
}
