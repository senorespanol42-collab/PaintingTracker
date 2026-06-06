import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  useListCategories,
  useCreateCategory,
  useUpdateCategory,
  useDeleteCategory,
} from "@workspace/api-client-react";
import { getListCategoriesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, Trash2, Check, X } from "lucide-react";
import { PLATFORMS, type PlatformKey } from "@/lib/constants";
import { useToast } from "@/hooks/use-toast";

const ALL_PLATFORMS = Object.keys(PLATFORMS) as PlatformKey[];

const platformColors: Record<string, string> = {
  avito: "bg-yellow-50 text-yellow-700 border-yellow-200",
  artmajeur: "bg-purple-50 text-purple-700 border-purple-200",
  vk: "bg-blue-50 text-blue-700 border-blue-200",
  telegram: "bg-sky-50 text-sky-700 border-sky-200",
  instagram: "bg-pink-50 text-pink-700 border-pink-200",
  facebook: "bg-indigo-50 text-indigo-700 border-indigo-200",
};

function PlatformPicker({
  selected,
  onChange,
}: {
  selected: string[];
  onChange: (platforms: string[]) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2 mt-2">
      {ALL_PLATFORMS.map((p) => {
        const active = selected.includes(p);
        return (
          <button
            key={p}
            type="button"
            onClick={() =>
              onChange(
                active ? selected.filter((x) => x !== p) : [...selected, p]
              )
            }
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
              active
                ? "bg-primary text-white border-primary"
                : "bg-secondary text-muted-foreground border-transparent"
            }`}
          >
            {PLATFORMS[p]}
          </button>
        );
      })}
    </div>
  );
}

function CategoryCard({
  category,
  onEdit,
  onDelete,
}: {
  category: { id: string; name: string; allowedPlatforms: string[] };
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="bg-white rounded-2xl border border-border p-4 shadow-sm"
    >
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold text-foreground text-base">{category.name}</h3>
        <div className="flex gap-2">
          <button
            onClick={onEdit}
            className="w-8 h-8 rounded-xl bg-secondary flex items-center justify-center active:scale-90 transition-transform"
          >
            <Pencil size={14} className="text-muted-foreground" />
          </button>
          <button
            onClick={onDelete}
            className="w-8 h-8 rounded-xl bg-red-50 flex items-center justify-center active:scale-90 transition-transform"
          >
            <Trash2 size={14} className="text-red-500" />
          </button>
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {category.allowedPlatforms.map((p) => (
          <span
            key={p}
            className={`text-[10px] px-2 py-1 rounded-lg border font-medium ${platformColors[p] ?? "bg-secondary text-muted-foreground border-transparent"}`}
          >
            {PLATFORMS[p as PlatformKey] ?? p}
          </span>
        ))}
        {category.allowedPlatforms.length === 0 && (
          <span className="text-xs text-muted-foreground">Платформы не выбраны</span>
        )}
      </div>
    </motion.div>
  );
}

export default function Categories() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: categories = [], isLoading } = useListCategories();
  const createCategory = useCreateCategory();
  const updateCategory = useUpdateCategory();
  const deleteCategory = useDeleteCategory();

  const [showCreate, setShowCreate] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [platforms, setPlatforms] = useState<string[]>([]);

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: getListCategoriesQueryKey() });

  const handleCreate = async () => {
    if (!name.trim()) return;
    if (platforms.length === 0) {
      toast({ description: "Выберите хотя бы одну платформу", variant: "destructive" });
      return;
    }
    await createCategory.mutateAsync({
      data: { name: name.trim(), allowedPlatforms: platforms as ("avito" | "artmajeur" | "vk" | "telegram" | "instagram" | "facebook")[] },
    });
    await invalidate();
    setName("");
    setPlatforms([]);
    setShowCreate(false);
    toast({ description: "Категория создана" });
  };

  const handleEdit = async (id: string) => {
    if (!name.trim()) return;
    await updateCategory.mutateAsync({
      id,
      data: { name: name.trim(), allowedPlatforms: platforms as ("avito" | "artmajeur" | "vk" | "telegram" | "instagram" | "facebook")[] },
    });
    await invalidate();
    setEditId(null);
    setName("");
    setPlatforms([]);
    toast({ description: "Категория обновлена" });
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Удалить эту категорию? Все товары в ней будут удалены.")) return;
    await deleteCategory.mutateAsync({ id });
    await invalidate();
    toast({ description: "Категория удалена" });
  };

  const startEdit = (cat: { id: string; name: string; allowedPlatforms: string[] }) => {
    setEditId(cat.id);
    setName(cat.name);
    setPlatforms(cat.allowedPlatforms);
    setShowCreate(false);
  };

  const cancelEdit = () => {
    setEditId(null);
    setShowCreate(false);
    setName("");
    setPlatforms([]);
  };

  return (
    <div className="pb-28">
      <div className="sticky top-0 z-20 bg-background/95 backdrop-blur-md pt-12 pb-3 px-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-foreground">Категории</h1>
          {!showCreate && !editId && (
            <button
              onClick={() => setShowCreate(true)}
              className="w-10 h-10 bg-primary rounded-full flex items-center justify-center shadow-md shadow-primary/25 active:scale-95 transition-transform"
            >
              <Plus size={20} className="text-white" />
            </button>
          )}
        </div>
      </div>

      <div className="px-4 space-y-3">
        <AnimatePresence>
          {(showCreate || editId !== null) && (
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.97 }}
              className="bg-white rounded-2xl border border-primary/30 p-4 shadow-md"
            >
              <p className="text-sm font-semibold text-foreground mb-3">
                {editId ? "Редактировать категорию" : "Новая категория"}
              </p>
              <input
                autoFocus
                type="text"
                placeholder="Название категории"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-secondary rounded-xl px-3.5 py-3 text-sm outline-none text-foreground placeholder:text-muted-foreground"
              />
              <p className="text-xs text-muted-foreground mt-3 mb-1 font-medium">Платформы для продажи:</p>
              <PlatformPicker selected={platforms} onChange={setPlatforms} />
              <div className="flex gap-2 mt-4">
                <button
                  onClick={cancelEdit}
                  className="flex-1 py-2.5 rounded-xl border border-border text-sm font-semibold text-muted-foreground flex items-center justify-center gap-1.5"
                >
                  <X size={14} /> Отмена
                </button>
                <button
                  onClick={() => (editId ? handleEdit(editId) : handleCreate())}
                  disabled={!name.trim()}
                  className="flex-1 py-2.5 rounded-xl bg-primary text-white text-sm font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  <Check size={14} /> Сохранить
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {isLoading && (
          <div className="space-y-3">
            {[1, 2].map((i) => (
              <div key={i} className="bg-white rounded-2xl h-24 animate-pulse border border-border" />
            ))}
          </div>
        )}

        <AnimatePresence>
          {categories.map((cat) =>
            editId === cat.id ? null : (
              <CategoryCard
                key={cat.id}
                category={cat}
                onEdit={() => startEdit(cat)}
                onDelete={() => handleDelete(cat.id)}
              />
            )
          )}
        </AnimatePresence>

        {!isLoading && categories.length === 0 && !showCreate && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-16"
          >
            <div className="w-20 h-20 rounded-full bg-secondary flex items-center justify-center mx-auto mb-4">
              <Plus size={32} className="text-muted-foreground" />
            </div>
            <p className="font-semibold text-foreground mb-1">Нет категорий</p>
            <p className="text-sm text-muted-foreground mb-5">
              Создайте категорию, чтобы начать добавлять товары
            </p>
            <button
              onClick={() => setShowCreate(true)}
              className="bg-primary text-white rounded-xl px-5 py-2.5 text-sm font-semibold"
            >
              Создать категорию
            </button>
          </motion.div>
        )}
      </div>
    </div>
  );
}
