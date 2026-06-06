import { useState } from "react";
import { useLocation } from "wouter";
import { Plus, Pencil, Trash2 } from "lucide-react";
import {
  useListCategories,
  useDeleteCategory,
  getListCategoriesQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { PlatformBadge } from "@/components/PlatformBadge";
import { useToast } from "@/hooks/use-toast";

export default function CategoriesScreen() {
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const { toast }   = useToast();
  const [deleteId, setDeleteId]     = useState<string | null>(null);
  const [deleteName, setDeleteName] = useState("");

  const { data: categories, isLoading } = useListCategories();
  const deleteCategory = useDeleteCategory({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListCategoriesQueryKey() });
        toast({ title: "Категория удалена" });
        setDeleteId(null);
      },
      onError: () => {
        toast({ title: "Ошибка при удалении", variant: "destructive" });
        setDeleteId(null);
      },
    },
  });

  return (
    <div className="flex flex-col h-full overflow-hidden relative">

      {/* Top Bar */}
      <div
        className="flex-shrink-0 px-4 pt-4 pb-3"
        style={{ background: "hsl(var(--md-surface-2))" }}
      >
        <p className="text-xs font-semibold tracking-widest uppercase" style={{ color: "hsl(var(--md-primary))" }}>
          Управление
        </p>
        <h1 className="text-2xl font-bold tracking-tight" style={{ color: "hsl(var(--md-on-surface))" }}>
          Категории
        </h1>
      </div>
      <div className="h-px flex-shrink-0" style={{ background: "hsl(var(--md-outline-variant))" }} />

      <div className="flex-1 overflow-y-auto scrollbar-thin p-4 space-y-3">
        {isLoading ? (
          [1, 2, 3].map((i) => <Skeleton key={i} className="h-24 w-full rounded-2xl" />)
        ) : !categories || categories.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div
              className="w-20 h-20 rounded-full flex items-center justify-center mb-5"
              style={{ background: "hsl(var(--md-primary-container))" }}
            >
              <Plus size={32} style={{ color: "hsl(var(--md-primary))" }} />
            </div>
            <p className="font-bold text-xl" style={{ color: "hsl(var(--md-on-surface))" }}>Категорий нет</p>
            <p className="text-sm mt-1 mb-6" style={{ color: "hsl(var(--md-on-surface-variant))" }}>
              Создайте первую категорию
            </p>
            <button className="md-btn-filled" onClick={() => navigate("/categories/new")}>
              Создать категорию
            </button>
          </div>
        ) : (
          categories.map((cat, idx) => (
            <div
              key={cat.id}
              data-testid={`card-category-${cat.id}`}
              className="md-card p-4"
              style={{ animationDelay: `${idx * 40}ms` }}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <p
                    className="font-bold text-base"
                    data-testid={`text-category-name-${cat.id}`}
                    style={{ color: "hsl(var(--md-on-surface))" }}
                  >
                    {cat.name}
                  </p>
                  <p className="text-xs mt-0.5 mb-2" style={{ color: "hsl(var(--md-on-surface-variant))" }}>
                    {cat.allowedPlatforms.length} платформ{cat.allowedPlatforms.length === 1 ? "а" : cat.allowedPlatforms.length < 5 ? "ы" : ""}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {cat.allowedPlatforms.map((p) => (
                      <PlatformBadge key={p} platform={p} />
                    ))}
                  </div>
                </div>
                <div className="flex gap-2 flex-shrink-0 pt-0.5">
                  <button
                    data-testid={`button-edit-category-${cat.id}`}
                    onClick={() => navigate(`/categories/${cat.id}/edit`)}
                    className="w-9 h-9 rounded-full flex items-center justify-center md-ripple transition-colors"
                    style={{ background: "hsl(var(--md-primary-container))", color: "hsl(var(--md-primary))" }}
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    data-testid={`button-delete-category-${cat.id}`}
                    onClick={() => { setDeleteId(cat.id); setDeleteName(cat.name); }}
                    className="w-9 h-9 rounded-full flex items-center justify-center md-ripple transition-colors"
                    style={{ background: "hsl(var(--md-error-container))", color: "hsl(var(--md-error))" }}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <button
        data-testid="button-add-category"
        onClick={() => navigate("/categories/new")}
        className="md-fab fab-enter fab-anchor"
      >
        <Plus size={24} strokeWidth={2.5} />
      </button>

      <ConfirmDialog
        open={!!deleteId}
        onOpenChange={(open) => { if (!open) setDeleteId(null); }}
        title="Удалить категорию?"
        description={`Все работы «${deleteName}» будут удалены вместе с размещениями.`}
        confirmLabel="Удалить"
        destructive
        onConfirm={() => { if (deleteId) deleteCategory.mutate({ id: deleteId }); }}
      />
    </div>
  );
}
