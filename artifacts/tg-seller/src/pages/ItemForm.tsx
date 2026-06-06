import { useState, useRef } from "react";
import { useLocation, useParams } from "wouter";
import { motion } from "framer-motion";
import {
  useCreateItem,
  useUpdateItem,
  useGetItem,
  useListCategories,
} from "@workspace/api-client-react";
import { getListItemsQueryKey, getGetItemQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Camera, X } from "lucide-react";
import { ITEM_STATUSES } from "@/lib/constants";
import { useToast } from "@/hooks/use-toast";

const STATUS_OPTIONS = [
  { key: "on-sale", label: "В продаже" },
  { key: "sold", label: "Продано" },
  { key: "finished", label: "Деньги получены" },
] as const;

export default function ItemForm() {
  const params = useParams<{ id?: string }>();
  const isEdit = !!params.id && !params.id?.includes("new");
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);

  const { data: item, isLoading: itemLoading } = useGetItem(params.id ?? "", {
    query: { enabled: isEdit, queryKey: getGetItemQueryKey(params.id ?? "") },
  });
  const { data: categories = [], isLoading: catsLoading } = useListCategories();
  const createItem = useCreateItem();
  const updateItem = useUpdateItem();

  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [gallery, setGallery] = useState("");
  const [status, setStatus] = useState<"on-sale" | "sold" | "finished">("on-sale");
  const [categoryId, setCategoryId] = useState("");
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [initialized, setInitialized] = useState(false);

  if (isEdit && item && !initialized) {
    setName(item.name);
    setPrice(String(item.price));
    setGallery(item.gallery ?? "");
    setStatus(item.status as "on-sale" | "sold" | "finished");
    setCategoryId(item.categoryId);
    setImagePreview(item.imageUrl ?? null);
    setInitialized(true);
  }

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const result = ev.target?.result as string;
      setImageBase64(result);
      setImagePreview(result);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async () => {
    if (!name.trim()) {
      toast({ description: "Введите название товара", variant: "destructive" });
      return;
    }
    const priceNum = parseFloat(price);
    if (!price || isNaN(priceNum) || priceNum <= 0) {
      toast({ description: "Введите корректную цену", variant: "destructive" });
      return;
    }
    if (!categoryId) {
      toast({ description: "Выберите категорию", variant: "destructive" });
      return;
    }

    const payload = {
      name: name.trim(),
      price: priceNum,
      gallery: gallery.trim() || undefined,
      status,
      categoryId,
      ...(imageBase64 && { imageBase64 }),
    };

    if (isEdit && params.id) {
      await updateItem.mutateAsync({ id: params.id, data: payload });
      queryClient.invalidateQueries({ queryKey: getGetItemQueryKey(params.id) });
      queryClient.invalidateQueries({ queryKey: getListItemsQueryKey() });
      toast({ description: "Товар обновлён" });
      navigate(`/catalog/${params.id}`);
    } else {
      const created = await createItem.mutateAsync({ data: payload as Parameters<typeof createItem.mutateAsync>[0]["data"] });
      queryClient.invalidateQueries({ queryKey: getListItemsQueryKey() });
      toast({ description: "Товар добавлен" });
      navigate(`/catalog/${(created as { id: string }).id}`);
    }
  };

  const isSubmitting = createItem.isPending || updateItem.isPending;

  if (isEdit && itemLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="pb-10">
      <div className="sticky top-0 z-20 bg-background/95 backdrop-blur-md">
        <div className="pt-12 pb-3 px-4 flex items-center gap-3">
          <button
            onClick={() => navigate(isEdit ? `/catalog/${params.id}` : "/catalog")}
            className="w-10 h-10 rounded-2xl bg-secondary flex items-center justify-center active:scale-90 transition-transform"
          >
            <ArrowLeft size={18} className="text-foreground" />
          </button>
          <h1 className="text-lg font-bold text-foreground">
            {isEdit ? "Редактировать товар" : "Новый товар"}
          </h1>
        </div>
      </div>

      <div className="px-4 space-y-5">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
        >
          <input type="file" ref={fileRef} className="hidden" accept="image/*" onChange={handleImageChange} />
          <button
            onClick={() => fileRef.current?.click()}
            className="w-full h-44 rounded-2xl border-2 border-dashed border-border bg-secondary flex flex-col items-center justify-center gap-2 active:scale-[0.99] transition-transform overflow-hidden relative"
          >
            {imagePreview ? (
              <>
                <img src={imagePreview} alt="Preview" className="absolute inset-0 w-full h-full object-cover rounded-2xl" />
                <div className="absolute inset-0 bg-black/30 rounded-2xl flex items-center justify-center">
                  <div className="bg-white/90 rounded-xl px-3 py-1.5 flex items-center gap-1.5">
                    <Camera size={14} className="text-foreground" />
                    <span className="text-xs font-semibold text-foreground">Изменить фото</span>
                  </div>
                </div>
              </>
            ) : (
              <>
                <Camera size={28} className="text-muted-foreground" />
                <p className="text-sm font-medium text-muted-foreground">Добавить фото товара</p>
                <p className="text-xs text-muted-foreground">Нажмите для выбора из галереи</p>
              </>
            )}
          </button>
          {imagePreview && (
            <button
              onClick={() => { setImagePreview(null); setImageBase64(null); }}
              className="mt-2 text-xs text-red-500 font-medium flex items-center gap-1"
            >
              <X size={12} /> Удалить фото
            </button>
          )}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white rounded-2xl border border-border p-4 space-y-4 shadow-sm"
        >
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Название товара *
            </label>
            <input
              type="text"
              placeholder="Например: Картина «Закат»"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full mt-1.5 bg-secondary rounded-xl px-3.5 py-3 text-sm outline-none text-foreground placeholder:text-muted-foreground"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Цена (руб.) *
            </label>
            <input
              type="number"
              inputMode="numeric"
              placeholder="5000"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="w-full mt-1.5 bg-secondary rounded-xl px-3.5 py-3 text-sm outline-none text-foreground placeholder:text-muted-foreground"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Галерея / место нахождения
            </label>
            <input
              type="text"
              placeholder="Например: Галерея «Арт-пространство»"
              value={gallery}
              onChange={(e) => setGallery(e.target.value)}
              className="w-full mt-1.5 bg-secondary rounded-xl px-3.5 py-3 text-sm outline-none text-foreground placeholder:text-muted-foreground"
            />
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="bg-white rounded-2xl border border-border p-4 shadow-sm"
        >
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            Категория *
          </label>
          {catsLoading ? (
            <div className="mt-2 h-10 bg-secondary rounded-xl animate-pulse" />
          ) : categories.length === 0 ? (
            <p className="text-sm text-muted-foreground mt-2">
              Нет категорий.{" "}
              <a href="/categories" className="text-primary font-semibold">Создать</a>
            </p>
          ) : (
            <div className="flex flex-wrap gap-2 mt-2">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryId(cat.id)}
                  className={`px-3.5 py-2 rounded-xl text-sm font-semibold transition-all ${
                    categoryId === cat.id
                      ? "bg-primary text-white shadow-sm"
                      : "bg-secondary text-muted-foreground"
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          )}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white rounded-2xl border border-border p-4 shadow-sm"
        >
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            Статус
          </label>
          <div className="flex flex-col gap-2 mt-2">
            {STATUS_OPTIONS.map((s) => (
              <button
                key={s.key}
                type="button"
                onClick={() => setStatus(s.key)}
                className={`w-full py-3 rounded-xl text-sm font-semibold text-left px-4 transition-all flex items-center justify-between ${
                  status === s.key
                    ? "bg-primary text-white"
                    : "bg-secondary text-foreground"
                }`}
              >
                {s.label}
                {status === s.key && (
                  <span className="w-5 h-5 rounded-full bg-white/30 flex items-center justify-center text-xs">✓</span>
                )}
              </button>
            ))}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
        >
          <button
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="w-full bg-primary text-white rounded-2xl py-4 font-bold text-base shadow-md shadow-primary/25 active:scale-[0.98] transition-transform disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {isSubmitting ? (
              <div className="w-5 h-5 border-2 border-white/50 border-t-white rounded-full animate-spin" />
            ) : (
              isEdit ? "Сохранить изменения" : "Добавить товар"
            )}
          </button>
        </motion.div>
      </div>
    </div>
  );
}
