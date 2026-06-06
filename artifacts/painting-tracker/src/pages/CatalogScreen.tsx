import { useState } from "react";
import { useLocation } from "wouter";
import { Plus, SlidersHorizontal, X } from "lucide-react";
import { useListItems, useListCategories, useGetStatsSummary } from "@workspace/api-client-react";
import { StatusBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { STATUS_LABELS, type ItemStatus } from "@/lib/constants";

const STATUSES: ItemStatus[] = ["on-sale", "sold", "finished"];

export default function CatalogScreen() {
  const [, navigate] = useLocation();
  const [statusFilter, setStatusFilter] = useState<ItemStatus | undefined>();
  const [categoryFilter, setCategoryFilter] = useState<string | undefined>();
  const [showFilters, setShowFilters] = useState(false);

  const { data: items, isLoading: loadingItems } = useListItems(
    { status: statusFilter, categoryId: categoryFilter },
    { query: { queryKey: ["items", statusFilter, categoryFilter] as const } }
  );
  const { data: categories } = useListCategories();
  const { data: stats } = useGetStatsSummary();

  const hasFilters = statusFilter || categoryFilter;

  return (
    <div className="flex flex-col h-full">
      {/* Stats bar */}
      <div className="bg-primary/8 border-b border-border px-4 py-2.5 flex gap-4 text-sm">
        <div className="flex flex-col items-center">
          <span className="font-bold text-foreground text-base leading-none">{stats?.totalItems ?? 0}</span>
          <span className="text-muted-foreground text-[10px] mt-0.5">Всего</span>
        </div>
        <div className="w-px bg-border" />
        <div className="flex flex-col items-center">
          <span className="font-bold text-blue-600 text-base leading-none">{stats?.byStatus["on-sale"] ?? 0}</span>
          <span className="text-muted-foreground text-[10px] mt-0.5">В продаже</span>
        </div>
        <div className="w-px bg-border" />
        <div className="flex flex-col items-center">
          <span className="font-bold text-amber-600 text-base leading-none">{stats?.byStatus["sold"] ?? 0}</span>
          <span className="text-muted-foreground text-[10px] mt-0.5">Продано</span>
        </div>
        <div className="w-px bg-border" />
        <div className="flex flex-col items-center">
          <span className="font-bold text-green-600 text-base leading-none">{stats?.byStatus["finished"] ?? 0}</span>
          <span className="text-muted-foreground text-[10px] mt-0.5">Завершено</span>
        </div>
        <div className="flex-1" />
        <button
          data-testid="toggle-filters"
          onClick={() => setShowFilters(!showFilters)}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition-colors
            ${hasFilters ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"}`}
        >
          <SlidersHorizontal size={13} />
          Фильтр
          {hasFilters && <span className="bg-primary-foreground text-primary rounded-full w-4 h-4 flex items-center justify-center text-[10px]">!</span>}
        </button>
      </div>

      {/* Filters panel */}
      {showFilters && (
        <div className="bg-card border-b border-border px-4 py-3 space-y-3 fade-in">
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Статус</p>
            <div className="flex flex-wrap gap-2">
              {STATUSES.map((s) => (
                <button
                  key={s}
                  data-testid={`filter-status-${s}`}
                  onClick={() => setStatusFilter(statusFilter === s ? undefined : s)}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition-colors
                    ${statusFilter === s ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"}`}
                >
                  {STATUS_LABELS[s]}
                </button>
              ))}
            </div>
          </div>
          {categories && categories.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Категория</p>
              <div className="flex flex-wrap gap-2">
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    data-testid={`filter-category-${cat.id}`}
                    onClick={() => setCategoryFilter(categoryFilter === cat.id ? undefined : cat.id)}
                    className={`px-3 py-1 rounded-full text-xs font-medium transition-colors
                      ${categoryFilter === cat.id ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"}`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>
          )}
          {hasFilters && (
            <button
              data-testid="clear-filters"
              onClick={() => { setStatusFilter(undefined); setCategoryFilter(undefined); }}
              className="flex items-center gap-1 text-xs text-destructive font-medium"
            >
              <X size={12} /> Сбросить фильтры
            </button>
          )}
        </div>
      )}

      {/* Items list */}
      <div className="flex-1 overflow-y-auto pb-20">
        {loadingItems ? (
          <div className="p-4 space-y-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-20 w-full rounded-xl" />
            ))}
          </div>
        ) : !items || items.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full py-16 px-8 text-center">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
              <Plus size={28} className="text-primary" />
            </div>
            {hasFilters ? (
              <>
                <p className="font-semibold text-foreground mb-1">Нет совпадений</p>
                <p className="text-sm text-muted-foreground">Нет работ, соответствующих выбранным фильтрам</p>
              </>
            ) : (
              <>
                <p className="font-semibold text-foreground mb-1">Каталог пуст</p>
                <p className="text-sm text-muted-foreground mb-4">Добавьте первую работу, чтобы начать</p>
                <Button
                  data-testid="add-first-item"
                  onClick={() => navigate("/items/new")}
                  size="sm"
                >
                  Добавить работу
                </Button>
              </>
            )}
          </div>
        ) : (
          <div className="p-4 space-y-3">
            {items.map((item) => (
              <div
                key={item.id}
                data-testid={`card-item-${item.id}`}
                className="bg-card rounded-xl border border-card-border shadow-sm p-3 flex gap-3 cursor-pointer active:scale-[0.99] transition-transform"
                onClick={() => navigate(`/items/${item.id}`)}
              >
                {/* Thumbnail */}
                <div className="w-16 h-16 rounded-lg overflow-hidden flex-shrink-0 bg-muted">
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="w-full h-full object-cover"
                      data-testid={`img-item-${item.id}`}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-muted-foreground text-xs">
                      Фото
                    </div>
                  )}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold text-sm text-foreground truncate" data-testid={`text-name-${item.id}`}>
                      {item.name}
                    </p>
                    <StatusBadge status={item.status} />
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">{item.categoryName}</p>
                  {item.gallery && (
                    <p className="text-xs text-muted-foreground truncate">{item.gallery}</p>
                  )}
                  <p className="text-sm font-bold text-primary mt-1" data-testid={`text-price-${item.id}`}>
                    {Number(item.price).toLocaleString("ru-RU")} ₽
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* FAB */}
      <button
        data-testid="button-add-item"
        onClick={() => navigate("/items/new")}
        className="fixed bottom-16 right-4 w-14 h-14 bg-primary text-primary-foreground rounded-full shadow-lg flex items-center justify-center active:scale-95 transition-transform z-40"
      >
        <Plus size={24} strokeWidth={2.5} />
      </button>
    </div>
  );
}
