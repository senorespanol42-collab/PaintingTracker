import { useState } from "react";
import { useLocation } from "wouter";
import { Plus, Pencil, Trash2 } from "lucide-react";
import {
  useListCategories,
  useDeleteCategory,
  getListCategoriesQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { PlatformBadge } from "@/components/PlatformBadge";
import { useToast } from "@/hooks/use-toast";

export default function CategoriesScreen() {
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [deleteId, setDeleteId] = useState<string | null>(null);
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
        toast({ title: "Ошибка при удалении категории", variant: "destructive" });
        setDeleteId(null);
      },
    },
  });

  return (
    <div className="flex flex-col h-full">
      <div className="p-4 space-y-3 overflow-y-auto pb-20">
        {isLoading ? (
          [1, 2, 3].map((i) => <Skeleton key={i} className="h-20 w-full rounded-xl" />)
        ) : !categories || categories.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
              <Plus size={28} className="text-primary" />
            </div>
            <p className="font-semibold text-foreground mb-1">Категорий нет</p>
            <p className="text-sm text-muted-foreground mb-4">Создайте категорию для ваших работ</p>
          </div>
        ) : (
          categories.map((cat) => (
            <div
              key={cat.id}
              data-testid={`card-category-${cat.id}`}
              className="bg-card rounded-xl border border-card-border shadow-sm p-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-foreground" data-testid={`text-category-name-${cat.id}`}>
                    {cat.name}
                  </p>
                  <div className="flex flex-wrap gap-1 mt-2">
                    {cat.allowedPlatforms.map((p) => (
                      <PlatformBadge key={p} platform={p} />
                    ))}
                  </div>
                </div>
                <div className="flex gap-2 flex-shrink-0">
                  <button
                    data-testid={`button-edit-category-${cat.id}`}
                    onClick={() => navigate(`/categories/${cat.id}/edit`)}
                    className="w-8 h-8 rounded-lg bg-secondary flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    data-testid={`button-delete-category-${cat.id}`}
                    onClick={() => { setDeleteId(cat.id); setDeleteName(cat.name); }}
                    className="w-8 h-8 rounded-lg bg-destructive/10 flex items-center justify-center text-destructive hover:bg-destructive/20 transition-colors"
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
        className="fixed bottom-16 right-4 w-14 h-14 bg-primary text-primary-foreground rounded-full shadow-lg flex items-center justify-center active:scale-95 transition-transform z-40"
      >
        <Plus size={24} strokeWidth={2.5} />
      </button>

      <ConfirmDialog
        open={!!deleteId}
        onOpenChange={(open) => { if (!open) setDeleteId(null); }}
        title="Удалить категорию?"
        description={`Все работы категории «${deleteName}» будут безвозвратно удалены вместе с их размещениями и метриками.`}
        confirmLabel="Удалить"
        destructive
        onConfirm={() => { if (deleteId) deleteCategory.mutate({ id: deleteId }); }}
      />
    </div>
  );
}
