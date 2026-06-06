import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { ArrowLeft, CheckCircle, XCircle, RotateCcw, Send } from "lucide-react";
import {
  useGetItem,
  usePublishItem,
  getGetItemQueryKey,
  getListItemsQueryKey,
  getGetStatsSummaryQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { PLATFORM_LABELS, type Platform } from "@/lib/constants";
import { PlatformBadge } from "@/components/PlatformBadge";

type PublishResultItem = {
  platform: string;
  success: boolean;
  listingId?: string | null;
  url?: string | null;
  error?: string | null;
};

export default function PublishScreen() {
  const params = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: item, isLoading } = useGetItem(params.id, {
    query: { enabled: !!params.id, queryKey: getGetItemQueryKey(params.id) },
  });

  const [selectedPlatforms, setSelectedPlatforms] = useState<Platform[]>([]);
  const [step, setStep] = useState<"select" | "confirm" | "results">("select");
  const [publishResults, setPublishResults] = useState<PublishResultItem[]>([]);

  useEffect(() => {
    if (item?.allowedPlatforms && item.allowedPlatforms.length === 1) {
      setSelectedPlatforms([item.allowedPlatforms[0] as Platform]);
    }
  }, [item]);

  const publishItem = usePublishItem({
    mutation: {
      onSuccess: (results) => {
        setPublishResults(results);
        setStep("results");
        queryClient.invalidateQueries({ queryKey: getGetItemQueryKey(params.id) });
        queryClient.invalidateQueries({ queryKey: getListItemsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetStatsSummaryQueryKey() });
      },
      onError: () => {
        toast({ title: "Ошибка при публикации", variant: "destructive" });
      },
    },
  });

  const togglePlatform = (p: Platform) => {
    setSelectedPlatforms((prev) =>
      prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]
    );
  };

  const handleRetry = (failedPlatforms: Platform[]) => {
    publishItem.mutate({ id: params.id, data: { platforms: failedPlatforms } });
  };

  if (isLoading || !item) {
    return (
      <div className="p-4 space-y-3">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  const allowedPlatforms = (item.allowedPlatforms ?? []) as Platform[];

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-3 px-4 py-3 border-b border-border bg-card">
        <button data-testid="button-back" onClick={() => navigate(`/items/${params.id}`)} className="p-1">
          <ArrowLeft size={20} />
        </button>
        <h1 className="font-semibold text-lg">Публикация</h1>
      </div>

      <div className="flex-1 overflow-y-auto p-4 pb-8 space-y-4">

        {/* Item summary */}
        <div className="bg-card rounded-xl border border-card-border p-3 flex gap-3">
          {item.imageUrl && (
            <img src={item.imageUrl} alt={item.name} className="w-16 h-16 rounded-lg object-cover flex-shrink-0" />
          )}
          <div>
            <p className="font-semibold text-foreground">{item.name}</p>
            <p className="text-primary font-bold">{Number(item.price).toLocaleString("ru-RU")} ₽</p>
            <p className="text-xs text-muted-foreground">{item.categoryName}</p>
          </div>
        </div>

        {step === "select" && (
          <>
            <div>
              <p className="font-medium text-sm mb-3">Выберите платформы</p>
              <div className="space-y-2">
                {allowedPlatforms.map((p) => (
                  <div key={p} className="flex items-center gap-3 p-3 bg-secondary/50 rounded-lg">
                    <Checkbox
                      id={`pub-${p}`}
                      data-testid={`checkbox-publish-${p}`}
                      checked={selectedPlatforms.includes(p)}
                      onCheckedChange={() => togglePlatform(p)}
                    />
                    <Label htmlFor={`pub-${p}`} className="font-normal cursor-pointer flex-1">
                      {PLATFORM_LABELS[p]}
                    </Label>
                  </div>
                ))}
              </div>
            </div>
            <Button
              data-testid="button-confirm-publish"
              className="w-full"
              disabled={selectedPlatforms.length === 0}
              onClick={() => setStep("confirm")}
            >
              <Send size={16} className="mr-2" />
              Продолжить
            </Button>
          </>
        )}

        {step === "confirm" && (
          <>
            <div>
              <p className="font-medium text-sm mb-2">Публикация на платформах:</p>
              <div className="flex flex-wrap gap-2">
                {selectedPlatforms.map((p) => (
                  <PlatformBadge key={p} platform={p} />
                ))}
              </div>
            </div>
            <div className="flex gap-3">
              <Button
                variant="outline"
                data-testid="button-back-to-select"
                className="flex-1"
                onClick={() => setStep("select")}
              >
                Назад
              </Button>
              <Button
                data-testid="button-publish"
                className="flex-1"
                disabled={publishItem.isPending}
                onClick={() => publishItem.mutate({ id: params.id, data: { platforms: selectedPlatforms } })}
              >
                {publishItem.isPending ? "Публикуется..." : "Опубликовать"}
              </Button>
            </div>
          </>
        )}

        {step === "results" && (
          <>
            <p className="font-medium text-sm">Результаты публикации</p>
            <div className="space-y-2">
              {publishResults.map((result) => (
                <div
                  key={result.platform}
                  data-testid={`result-${result.platform}`}
                  className={`flex items-center gap-3 p-3 rounded-xl border
                    ${result.success ? "bg-green-50 border-green-200" : "bg-red-50 border-red-200"}`}
                >
                  {result.success ? (
                    <CheckCircle size={18} className="text-green-600 flex-shrink-0" />
                  ) : (
                    <XCircle size={18} className="text-red-600 flex-shrink-0" />
                  )}
                  <span className="flex-1 text-sm font-medium">
                    {PLATFORM_LABELS[result.platform as Platform] ?? result.platform}
                  </span>
                  {!result.success && (
                    <p className="text-xs text-red-600 truncate max-w-[100px]">Ошибка</p>
                  )}
                </div>
              ))}
            </div>
            {publishResults.some((r) => !r.success) && (
              <Button
                variant="outline"
                data-testid="button-retry-failed"
                className="w-full"
                disabled={publishItem.isPending}
                onClick={() =>
                  handleRetry(
                    publishResults.filter((r) => !r.success).map((r) => r.platform as Platform)
                  )
                }
              >
                <RotateCcw size={15} className="mr-2" />
                {publishItem.isPending ? "Повтор..." : "Повторить для ошибочных"}
              </Button>
            )}
            <Button
              data-testid="button-done-publish"
              className="w-full"
              onClick={() => navigate(`/items/${params.id}`)}
            >
              Готово
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
