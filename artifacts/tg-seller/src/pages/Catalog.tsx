import { useState } from "react";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { useListItems, useListCategories, useUpdateItem } from "@workspace/api-client-react";
import { getListItemsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Package, Plus, Search, ChevronRight, X } from "lucide-react";
import { ITEM_STATUSES } from "@/lib/constants";
import { formatPrice } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

const statusColors: Record<string, string> = {
  "on-sale": "bg-blue-50 text-blue-700",
  "sold": "bg-orange-50 text-orange-700",
  "finished": "bg-green-50 text-green-700",
};

const STATUS_TABS = [
  { key: "", label: "Все" },
  { key: "on-sale", label: "В продаже" },
  { key: "sold", label: "Продано" },
  { key: "finished", label: "Получено" },
];

export default function Catalog() {
  const [statusFilter, setStatusFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [search, setSearch] = useState("");
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const params = {
    ...(statusFilter && { status: statusFilter as "on-sale" | "sold" | "finished" }),
    ...(categoryFilter && { categoryId: categoryFilter }),
  };

  const { data: items = [], isLoading } = useListItems(params, {
    query: { queryKey: getListItemsQueryKey(params) },
  });
  const { data: categories = [] } = useListCategories();
  const updateItem = useUpdateItem();

  const filtered = items.filter((item) =>
    search === "" ||
    item.name.toLowerCase().includes(search.toLowerCase()) ||
    item.categoryName?.toLowerCase().includes(search.toLowerCase())
  );

  const quickStatus = async (id: string, status: "on-sale" | "sold" | "finished") => {
    await updateItem.mutateAsync({ id, data: { status } });
    queryClient.invalidateQueries({ queryKey: getListItemsQueryKey(params) });
    toast({ description: "Статус обновлён" });
  };

  return (
    <div className="pb-28">
      <div className="sticky top-0 z-20 bg-background/95 backdrop-blur-md">
        <div className="pt-12 pb-3 px-4">
          <div className="flex items-center justify-between mb-3">
            <h1 className="text-xl font-bold text-foreground">Каталог</h1>
            <Link href="/catalog/new">
              <button className="w-10 h-10 bg-primary rounded-full flex items-center justify-center shadow-md shadow-primary/25 active:scale-95 transition-transform">
                <Plus size={20} className="text-white" />
              </button>
            </Link>
          </div>
          <div className="relative mb-3">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              placeholder="Поиск товаров..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-secondary rounded-xl pl-9 pr-9 py-2.5 text-sm outline-none text-foreground placeholder:text-muted-foreground"
            />
            {search && (
              <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2">
                <X size={14} className="text-muted-foreground" />
              </button>
            )}
          </div>
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setStatusFilter(tab.key)}
                className={`flex-shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                  statusFilter === tab.key
                    ? "bg-primary text-white shadow-sm"
                    : "bg-secondary text-muted-foreground"
                }`}
              >
                {tab.label}
              </button>
            ))}
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setCategoryFilter(categoryFilter === cat.id ? "" : cat.id)}
                className={`flex-shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                  categoryFilter === cat.id
                    ? "bg-foreground text-background"
                    : "bg-secondary text-muted-foreground"
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="px-4 space-y-3">
        {isLoading && (
          <div className="space-y-3 mt-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white rounded-2xl h-[88px] animate-pulse border border-border" />
            ))}
          </div>
        )}

        <AnimatePresence>
          {!isLoading && filtered.map((item, idx) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.2, delay: idx * 0.04 }}
            >
              <Link href={`/catalog/${item.id}`}>
                <div className="bg-white rounded-2xl border border-border p-3.5 flex items-center gap-3 active:scale-[0.99] transition-transform shadow-sm">
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="w-14 h-14 rounded-xl object-cover flex-shrink-0"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-xl bg-secondary flex items-center justify-center flex-shrink-0">
                      <Package size={22} className="text-muted-foreground" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm text-foreground truncate">{item.name}</p>
                    <p className="text-xs text-muted-foreground">{item.categoryName}</p>
                    {item.gallery && (
                      <p className="text-xs text-muted-foreground truncate">{item.gallery}</p>
                    )}
                    <span className={`inline-block mt-1 text-[10px] px-2 py-0.5 rounded-full font-semibold ${statusColors[item.status]}`}>
                      {ITEM_STATUSES[item.status as keyof typeof ITEM_STATUSES]}
                    </span>
                  </div>
                  <div className="flex-shrink-0 text-right">
                    <p className="font-bold text-sm text-foreground">{formatPrice(item.price)}</p>
                    <ChevronRight size={16} className="text-muted-foreground ml-auto mt-1" />
                  </div>
                </div>
              </Link>
            </motion.div>
          ))}
        </AnimatePresence>

        {!isLoading && filtered.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-16"
          >
            <div className="w-20 h-20 rounded-full bg-secondary flex items-center justify-center mx-auto mb-4">
              <Package size={36} className="text-muted-foreground" />
            </div>
            <p className="text-base font-semibold text-foreground mb-1">Товаров не найдено</p>
            <p className="text-sm text-muted-foreground mb-5">
              {search ? "Попробуйте изменить запрос" : "Добавьте первый товар"}
            </p>
            {!search && (
              <Link href="/catalog/new">
                <button className="bg-primary text-white rounded-xl px-5 py-2.5 text-sm font-semibold">
                  Добавить товар
                </button>
              </Link>
            )}
          </motion.div>
        )}
      </div>
    </div>
  );
}
