import { useState } from "react";
import { useLocation } from "wouter";
import { Plus, SlidersHorizontal, X, TrendingUp, Tag, CheckCircle2 } from "lucide-react";
import { useListItems, useListCategories, useGetStatsSummary } from "@workspace/api-client-react";
import { StatusBadge } from "@/components/StatusBadge";
import { Skeleton } from "@/components/ui/skeleton";
import { STATUS_LABELS, type ItemStatus } from "@/lib/constants";

const STATUSES: ItemStatus[] = ["on-sale", "sold", "finished"];

const STAT_ICONS = {
  "on-sale":  { icon: TrendingUp, color: "hsl(218 91% 48%)", bg: "hsl(218 91% 48% / 0.10)" },
  "sold":     { icon: Tag,        color: "hsl(38 92% 42%)",  bg: "hsl(38 92% 42% / 0.10)"  },
  "finished": { icon: CheckCircle2, color: "hsl(142 56% 38%)", bg: "hsl(142 56% 38% / 0.10)" },
};

export default function CatalogScreen() {
  const [, navigate] = useLocation();
  const [statusFilter, setStatusFilter]   = useState<ItemStatus | undefined>();
  const [categoryFilter, setCategoryFilter] = useState<string | undefined>();
  const [showFilters, setShowFilters]     = useState(false);

  const { data: items, isLoading: loadingItems } = useListItems(
    { status: statusFilter, categoryId: categoryFilter },
    { query: { queryKey: ["items", statusFilter, categoryFilter] as const } }
  );
  const { data: categories } = useListCategories();
  const { data: stats }      = useGetStatsSummary();

  const hasFilters = statusFilter || categoryFilter;

  return (
    <div className="flex flex-col h-full overflow-hidden relative">

      {/* ── MD3 Top App Bar ── */}
      <div
        className="flex-shrink-0 px-4 pt-4 pb-3 flex items-center justify-between"
        style={{ background: "hsl(var(--md-surface-2))" }}
      >
        <div>
          <p className="text-xs font-semibold tracking-widest uppercase" style={{ color: "hsl(var(--md-primary))" }}>
            Painting Tracker
          </p>
          <h1 className="text-2xl font-bold tracking-tight" style={{ color: "hsl(var(--md-on-surface))" }}>
            Каталог
          </h1>
        </div>
        <button
          data-testid="toggle-filters"
          onClick={() => setShowFilters(!showFilters)}
          className="w-10 h-10 rounded-full flex items-center justify-center md-ripple transition-colors"
          style={{
            background: hasFilters ? "hsl(var(--md-primary-container))" : "hsl(var(--md-surface-variant))",
            color: hasFilters ? "hsl(var(--md-primary))" : "hsl(var(--md-on-surface-variant))",
          }}
        >
          {hasFilters ? <X size={18} /> : <SlidersHorizontal size={18} />}
        </button>
      </div>
      <div className="h-px flex-shrink-0" style={{ background: "hsl(var(--md-outline-variant))" }} />

      {/* ── Stats Row ── */}
      <div
        className="flex-shrink-0 px-4 py-3 grid grid-cols-4 gap-2"
        style={{ background: "hsl(var(--md-surface-1))" }}
      >
        {/* Total */}
        <div className="col-span-1 flex flex-col items-center py-2 rounded-2xl"
          style={{ background: "hsl(var(--md-primary-container))" }}>
          <span className="text-xl font-bold" style={{ color: "hsl(var(--md-on-primary-container))" }}>
            {stats?.totalItems ?? 0}
          </span>
          <span className="text-[9px] font-semibold uppercase tracking-wide mt-0.5"
            style={{ color: "hsl(var(--md-on-primary-container))" }}>
            Всего
          </span>
        </div>
        {/* Per-status */}
        {STATUSES.map((s) => {
          const { color, bg } = STAT_ICONS[s];
          const shortLabel: Record<ItemStatus, string> = { "on-sale": "Продажа", "sold": "Продано", "finished": "Готово" };
          return (
            <div key={s}
              className="flex flex-col items-center py-2 rounded-2xl cursor-pointer transition-all"
              style={{ background: bg }}
              onClick={() => setStatusFilter(statusFilter === s ? undefined : s)}
            >
              <span className="text-xl font-bold" style={{ color }}>
                {stats?.byStatus[s] ?? 0}
              </span>
              <span className="text-[9px] font-semibold uppercase tracking-wide mt-0.5" style={{ color }}>
                {shortLabel[s]}
              </span>
            </div>
          );
        })}
      </div>

      {/* ── Filters ── */}
      {showFilters && (
        <div
          className="flex-shrink-0 px-4 py-3 space-y-3 fade-in"
          style={{ background: "hsl(var(--md-surface-1))", borderBottom: "1px solid hsl(var(--md-outline-variant))" }}
        >
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest mb-2" style={{ color: "hsl(var(--md-on-surface-variant))" }}>
              Статус
            </p>
            <div className="flex flex-wrap gap-2">
              {STATUSES.map((s) => (
                <button
                  key={s}
                  data-testid={`filter-status-${s}`}
                  onClick={() => setStatusFilter(statusFilter === s ? undefined : s)}
                  className="md-chip md-ripple transition-all"
                  style={
                    statusFilter === s
                      ? { background: "hsl(var(--md-primary))", color: "hsl(var(--md-on-primary))" }
                      : { background: "hsl(var(--md-surface-variant))", color: "hsl(var(--md-on-surface-variant))" }
                  }
                >
                  {STATUS_LABELS[s]}
                </button>
              ))}
            </div>
          </div>
          {categories && categories.length > 0 && (
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest mb-2" style={{ color: "hsl(var(--md-on-surface-variant))" }}>
                Категория
              </p>
              <div className="flex flex-wrap gap-2">
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    data-testid={`filter-category-${cat.id}`}
                    onClick={() => setCategoryFilter(categoryFilter === cat.id ? undefined : cat.id)}
                    className="md-chip md-ripple transition-all"
                    style={
                      categoryFilter === cat.id
                        ? { background: "hsl(var(--md-primary))", color: "hsl(var(--md-on-primary))" }
                        : { background: "hsl(var(--md-surface-variant))", color: "hsl(var(--md-on-surface-variant))" }
                    }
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
              className="text-xs font-semibold flex items-center gap-1"
              style={{ color: "hsl(var(--md-error))" }}
            >
              <X size={12} /> Сбросить фильтры
            </button>
          )}
        </div>
      )}

      {/* ── Items list ── */}
      <div className="flex-1 overflow-y-auto scrollbar-thin">
        {loadingItems ? (
          <div className="p-4 space-y-3">
            {[1, 2, 3].map((i) => <Skeleton key={i} className="h-24 w-full rounded-2xl" />)}
          </div>
        ) : !items || items.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full py-16 px-8 text-center">
            <div
              className="w-20 h-20 rounded-full flex items-center justify-center mb-5 shadow-sm"
              style={{ background: "hsl(var(--md-primary-container))" }}
            >
              <Plus size={32} style={{ color: "hsl(var(--md-primary))" }} />
            </div>
            {hasFilters ? (
              <>
                <p className="font-semibold text-lg" style={{ color: "hsl(var(--md-on-surface))" }}>Нет совпадений</p>
                <p className="text-sm mt-1" style={{ color: "hsl(var(--md-on-surface-variant))" }}>
                  Попробуйте изменить фильтры
                </p>
              </>
            ) : (
              <>
                <p className="font-bold text-xl" style={{ color: "hsl(var(--md-on-surface))" }}>Каталог пуст</p>
                <p className="text-sm mt-1 mb-6" style={{ color: "hsl(var(--md-on-surface-variant))" }}>
                  Добавьте первую работу
                </p>
                <button
                  data-testid="add-first-item"
                  onClick={() => navigate("/items/new")}
                  className="md-btn-filled"
                >
                  Добавить работу
                </button>
              </>
            )}
          </div>
        ) : (
          <div className="p-4 space-y-3 pb-4">
            {items.map((item, idx) => (
              <div
                key={item.id}
                data-testid={`card-item-${item.id}`}
                className="md-card md-ripple cursor-pointer"
                style={{ animationDelay: `${idx * 40}ms` }}
                onClick={() => navigate(`/items/${item.id}`)}
              >
                <div className="flex gap-0 overflow-hidden">
                  {/* Thumbnail */}
                  <div className="w-[88px] h-[88px] flex-shrink-0" style={{ background: "hsl(var(--md-surface-variant))" }}>
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="w-full h-full object-cover"
                        data-testid={`img-item-${item.id}`}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-2xl">🎨</div>
                    )}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0 p-3 flex flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <p
                        className="font-semibold text-sm leading-tight truncate"
                        data-testid={`text-name-${item.id}`}
                        style={{ color: "hsl(var(--md-on-surface))" }}
                      >
                        {item.name}
                      </p>
                      <StatusBadge status={item.status} />
                    </div>
                    <div>
                      <p className="text-xs mt-1" style={{ color: "hsl(var(--md-on-surface-variant))" }}>
                        {item.categoryName}
                        {item.gallery ? ` · ${item.gallery}` : ""}
                      </p>
                      <p
                        className="text-base font-bold mt-1.5"
                        data-testid={`text-price-${item.id}`}
                        style={{ color: "hsl(var(--md-primary))" }}
                      >
                        {Number(item.price).toLocaleString("ru-RU")} ₽
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── MD3 FAB ── */}
      <button
        data-testid="button-add-item"
        onClick={() => navigate("/items/new")}
        className="md-fab fab-enter fab-anchor"
        style={{ borderRadius: "16px" }}
      >
        <Plus size={24} strokeWidth={2.5} />
      </button>
    </div>
  );
}
