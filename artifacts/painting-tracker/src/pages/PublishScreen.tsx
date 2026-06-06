import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { ArrowLeft, CheckCircle, XCircle, RotateCcw, Send } from "lucide-react";
import {
  useGetItem, usePublishItem,
  getGetItemQueryKey, getListItemsQueryKey, getGetStatsSummaryQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { PLATFORM_LABELS, type Platform } from "@/lib/constants";
import { PlatformBadge } from "@/components/PlatformBadge";

type PublishResult = { platform: string; success: boolean; listingId?: string | null; url?: string | null; error?: string | null };

export default function PublishScreen() {
  const params      = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const queryClient  = useQueryClient();
  const { toast }    = useToast();

  const { data: item, isLoading } = useGetItem(params.id, {
    query: { queryKey: getGetItemQueryKey(params.id) },
  });

  const [selected, setSelected]   = useState<Platform[]>([]);
  const [step, setStep]           = useState<"select" | "confirm" | "results">("select");
  const [results, setResults]     = useState<PublishResult[]>([]);

  useEffect(() => {
    if (item?.allowedPlatforms?.length === 1) setSelected([item.allowedPlatforms[0] as Platform]);
  }, [item]);

  const publishItem = usePublishItem({
    mutation: {
      onSuccess: (res) => {
        setResults(res);
        setStep("results");
        queryClient.invalidateQueries({ queryKey: getGetItemQueryKey(params.id) });
        queryClient.invalidateQueries({ queryKey: getListItemsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetStatsSummaryQueryKey() });
      },
      onError: () => toast({ title: "Ошибка при публикации", variant: "destructive" }),
    },
  });

  const toggle = (p: Platform) =>
    setSelected((prev) => prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]);

  if (isLoading || !item) {
    return (
      <div className="p-4 space-y-3">
        <Skeleton className="h-14 w-full rounded-2xl" />
        <Skeleton className="h-36 w-full rounded-2xl" />
      </div>
    );
  }

  const allowed = (item.allowedPlatforms ?? []) as Platform[];

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Top Bar */}
      <div
        className="flex-shrink-0 flex items-center gap-1 px-2 h-14"
        style={{ background: "hsl(var(--md-surface-2))" }}
      >
        <button
          data-testid="button-back"
          onClick={() => navigate(`/items/${params.id}`)}
          className="w-10 h-10 flex items-center justify-center rounded-full md-ripple flex-shrink-0"
          style={{ color: "hsl(var(--md-on-surface-variant))" }}
        >
          <ArrowLeft size={22} />
        </button>
        <h1 className="font-semibold text-lg px-1 flex-1" style={{ color: "hsl(var(--md-on-surface))" }}>
          Публикация
        </h1>
      </div>
      <div className="h-px flex-shrink-0" style={{ background: "hsl(var(--md-outline-variant))" }} />

      <div className="flex-1 overflow-y-auto scrollbar-thin p-4 space-y-4">

        {/* Item card */}
        <div
          className="flex gap-3 rounded-3xl p-3 items-center"
          style={{ background: "hsl(var(--md-primary-container))" }}
        >
          {item.imageUrl && (
            <img src={item.imageUrl} alt={item.name} className="w-14 h-14 rounded-2xl object-cover flex-shrink-0" />
          )}
          {!item.imageUrl && (
            <div className="w-14 h-14 rounded-2xl flex-shrink-0 flex items-center justify-center text-2xl"
              style={{ background: "hsl(var(--md-surface-3))" }}>🎨</div>
          )}
          <div>
            <p className="font-bold" style={{ color: "hsl(var(--md-on-primary-container))" }}>{item.name}</p>
            <p className="font-black text-lg" style={{ color: "hsl(var(--md-primary))" }}>
              {Number(item.price).toLocaleString("ru-RU")} ₽
            </p>
          </div>
        </div>

        {/* Step 1 – Select */}
        {step === "select" && (
          <div className="space-y-3">
            <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: "hsl(var(--md-on-surface-variant))" }}>
              Выберите платформы
            </p>
            <div className="space-y-2">
              {allowed.map((p) => {
                const active = selected.includes(p);
                return (
                  <button
                    key={p}
                    data-testid={`checkbox-publish-${p}`}
                    onClick={() => toggle(p)}
                    className="w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl text-left md-ripple transition-all"
                    style={{
                      background: active ? "hsl(var(--md-primary-container))" : "hsl(var(--md-surface-variant))",
                      border: `2px solid ${active ? "hsl(var(--md-primary))" : "transparent"}`,
                    }}
                  >
                    {/* Custom checkbox */}
                    <div
                      className="w-5 h-5 rounded-full border-2 flex-shrink-0 flex items-center justify-center transition-all"
                      style={{
                        borderColor: active ? "hsl(var(--md-primary))" : "hsl(var(--md-outline))",
                        background: active ? "hsl(var(--md-primary))" : "transparent",
                      }}
                    >
                      {active && <div className="w-2 h-2 rounded-full bg-white" />}
                    </div>
                    <span
                      className="font-semibold text-sm"
                      style={{ color: active ? "hsl(var(--md-on-primary-container))" : "hsl(var(--md-on-surface))" }}
                    >
                      {PLATFORM_LABELS[p]}
                    </span>
                    {active && <CheckCircle size={16} className="ml-auto" style={{ color: "hsl(var(--md-primary))" }} />}
                  </button>
                );
              })}
            </div>

            <button
              data-testid="button-confirm-publish"
              className="md-btn-filled w-full h-12 rounded-2xl text-base mt-4"
              disabled={selected.length === 0}
              onClick={() => setStep("confirm")}
            >
              <Send size={18} className="mr-2" /> Далее ({selected.length})
            </button>
          </div>
        )}

        {/* Step 2 – Confirm */}
        {step === "confirm" && (
          <div className="space-y-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest mb-2" style={{ color: "hsl(var(--md-on-surface-variant))" }}>
                Будет опубликовано на
              </p>
              <div className="flex flex-wrap gap-2">
                {selected.map((p) => <PlatformBadge key={p} platform={p} />)}
              </div>
            </div>

            <div
              className="rounded-2xl p-4 text-sm"
              style={{ background: "hsl(var(--md-secondary-container))", color: "hsl(var(--md-on-secondary-container))" }}
            >
              После публикации статус работы автоматически изменится на «В продаже», если он ещё не был установлен.
            </div>

            <div className="flex gap-3">
              <button
                data-testid="button-back-to-select"
                className="md-btn-outlined flex-1 h-12 rounded-2xl"
                onClick={() => setStep("select")}
              >
                Назад
              </button>
              <button
                data-testid="button-publish"
                className="md-btn-filled flex-1 h-12 rounded-2xl"
                disabled={publishItem.isPending}
                onClick={() => publishItem.mutate({ id: params.id, data: { platforms: selected } })}
              >
                {publishItem.isPending ? "Публикация…" : "Опубликовать"}
              </button>
            </div>
          </div>
        )}

        {/* Step 3 – Results */}
        {step === "results" && (
          <div className="space-y-3">
            <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: "hsl(var(--md-on-surface-variant))" }}>
              Результаты
            </p>
            {results.map((r) => (
              <div
                key={r.platform}
                data-testid={`result-${r.platform}`}
                className="flex items-center gap-3 px-4 py-3 rounded-2xl"
                style={{
                  background: r.success ? "hsl(142 56% 38% / 0.12)" : "hsl(4 76% 44% / 0.10)",
                  border: `1.5px solid ${r.success ? "hsl(142 56% 38% / 0.30)" : "hsl(4 76% 44% / 0.25)"}`,
                }}
              >
                {r.success
                  ? <CheckCircle size={20} style={{ color: "hsl(142 56% 38%)" }} />
                  : <XCircle    size={20} style={{ color: "hsl(4 76% 44%)" }} />
                }
                <span className="flex-1 font-semibold text-sm" style={{ color: "hsl(var(--md-on-surface))" }}>
                  {PLATFORM_LABELS[r.platform as Platform] ?? r.platform}
                </span>
                {r.success
                  ? <span className="text-xs font-semibold" style={{ color: "hsl(142 56% 34%)" }}>Успешно</span>
                  : <span className="text-xs font-semibold" style={{ color: "hsl(4 76% 44%)" }}>Ошибка</span>
                }
              </div>
            ))}

            {results.some((r) => !r.success) && (
              <button
                data-testid="button-retry-failed"
                className="md-btn-outlined w-full h-12 rounded-2xl"
                disabled={publishItem.isPending}
                onClick={() => publishItem.mutate({
                  id: params.id,
                  data: { platforms: results.filter((r) => !r.success).map((r) => r.platform as Platform) }
                })}
              >
                <RotateCcw size={15} className="mr-2" />
                {publishItem.isPending ? "Повтор…" : "Повторить для неудачных"}
              </button>
            )}

            <button
              data-testid="button-done-publish"
              className="md-btn-filled w-full h-12 rounded-2xl"
              onClick={() => navigate(`/items/${params.id}`)}
            >
              Готово
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
