import { useEffect } from "react";
import { useLocation, useParams } from "wouter";
import { ArrowLeft, Check } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  useCreateCategory, useUpdateCategory, useGetCategory,
  getListCategoriesQueryKey, getGetCategoryQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { ALL_PLATFORMS, PLATFORM_LABELS, type Platform } from "@/lib/constants";

const schema = z.object({
  name:             z.string().min(1, "Введите название"),
  allowedPlatforms: z.array(z.string()).min(1, "Выберите хотя бы одну платформу"),
});
type FormData = z.infer<typeof schema>;

function MdInput({ label, error, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string }) {
  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-widest mb-1.5" style={{ color: "hsl(var(--md-on-surface-variant))" }}>
        {label}
      </p>
      <input
        {...props}
        className="w-full h-14 px-4 rounded-2xl text-sm font-medium outline-none transition-all border-2 border-transparent focus:border-[hsl(218_91%_48%)]"
        style={{
          background: "hsl(var(--md-surface-variant))",
          color: "hsl(var(--md-on-surface))",
          borderColor: error ? "hsl(var(--md-error))" : undefined,
        }}
        onFocus={(e) => { e.currentTarget.style.borderColor = "hsl(218 91% 48%)"; }}
        onBlur={(e)  => { if (!error) e.currentTarget.style.borderColor = "transparent"; }}
      />
      {error && <p className="text-xs mt-1 font-medium" style={{ color: "hsl(var(--md-error))" }}>{error}</p>}
    </div>
  );
}

export default function CategoryFormScreen() {
  const params = useParams<{ id?: string }>();
  const [, navigate] = useLocation();
  const queryClient  = useQueryClient();
  const { toast }    = useToast();
  const isEdit = !!params.id;

  const { data: category, isLoading } = useGetCategory(params.id!, {
    query: { enabled: isEdit, queryKey: getGetCategoryQueryKey(params.id!) },
  });

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", allowedPlatforms: [] },
  });

  useEffect(() => {
    if (category) form.reset({ name: category.name, allowedPlatforms: category.allowedPlatforms });
  }, [category]);

  const createCategory = useCreateCategory({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListCategoriesQueryKey() });
        toast({ title: "Категория создана" });
        navigate("/categories");
      },
      onError: () => toast({ title: "Ошибка при создании", variant: "destructive" }),
    },
  });

  const updateCategory = useUpdateCategory({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListCategoriesQueryKey() });
        if (params.id) queryClient.invalidateQueries({ queryKey: getGetCategoryQueryKey(params.id) });
        toast({ title: "Категория обновлена" });
        navigate("/categories");
      },
      onError: () => toast({ title: "Ошибка при обновлении", variant: "destructive" }),
    },
  });

  const onSubmit = (data: FormData) => {
    if (isEdit && params.id) {
      updateCategory.mutate({ id: params.id, data: { name: data.name, allowedPlatforms: data.allowedPlatforms as Platform[] } });
    } else {
      createCategory.mutate({ data: { name: data.name, allowedPlatforms: data.allowedPlatforms as Platform[] } });
    }
  };

  const isPending = createCategory.isPending || updateCategory.isPending;
  const platforms = form.watch("allowedPlatforms");

  const togglePlatform = (p: Platform) => {
    const cur = form.getValues("allowedPlatforms");
    form.setValue(
      "allowedPlatforms",
      cur.includes(p) ? cur.filter((x) => x !== p) : [...cur, p],
      { shouldValidate: true }
    );
  };

  if (isEdit && isLoading) {
    return (
      <div className="p-4 space-y-4">
        <Skeleton className="h-14 w-full rounded-2xl" />
        <Skeleton className="h-48 w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Top Bar */}
      <div
        className="flex-shrink-0 flex items-center gap-1 px-2 h-14"
        style={{ background: "hsl(var(--md-surface-2))" }}
      >
        <button
          data-testid="button-back"
          onClick={() => navigate("/categories")}
          className="w-10 h-10 flex items-center justify-center rounded-full md-ripple flex-shrink-0"
          style={{ color: "hsl(var(--md-on-surface-variant))" }}
        >
          <ArrowLeft size={22} />
        </button>
        <h1 className="font-semibold text-lg px-1 flex-1" style={{ color: "hsl(var(--md-on-surface))" }}>
          {isEdit ? "Редактировать категорию" : "Новая категория"}
        </h1>
      </div>
      <div className="h-px flex-shrink-0" style={{ background: "hsl(var(--md-outline-variant))" }} />

      <form onSubmit={form.handleSubmit(onSubmit)} className="flex-1 overflow-y-auto scrollbar-thin p-4 space-y-5">
        <MdInput
          label="Название *"
          placeholder="Например: Картины"
          data-testid="input-category-name"
          error={form.formState.errors.name?.message}
          {...form.register("name")}
        />

        <div>
          <p className="text-xs font-bold uppercase tracking-widest mb-2" style={{ color: "hsl(var(--md-on-surface-variant))" }}>
            Платформы для публикации
          </p>
          <div className="space-y-2">
            {ALL_PLATFORMS.map((p) => {
              const active = platforms.includes(p);
              return (
                <button
                  key={p}
                  type="button"
                  data-testid={`checkbox-platform-${p}`}
                  onClick={() => togglePlatform(p)}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-left md-ripple transition-all"
                  style={{
                    background: active ? "hsl(var(--md-primary-container))" : "hsl(var(--md-surface-variant))",
                    border: `2px solid ${active ? "hsl(var(--md-primary))" : "transparent"}`,
                  }}
                >
                  <div
                    className="w-5 h-5 rounded flex-shrink-0 flex items-center justify-center transition-all"
                    style={{
                      background: active ? "hsl(var(--md-primary))" : "transparent",
                      border: `2px solid ${active ? "hsl(var(--md-primary))" : "hsl(var(--md-outline))"}`,
                      borderRadius: "6px",
                    }}
                  >
                    {active && <Check size={12} style={{ color: "hsl(var(--md-on-primary))" }} strokeWidth={3} />}
                  </div>
                  <span
                    className="font-medium text-sm flex-1"
                    style={{ color: active ? "hsl(var(--md-on-primary-container))" : "hsl(var(--md-on-surface))" }}
                  >
                    {PLATFORM_LABELS[p]}
                  </span>
                </button>
              );
            })}
          </div>
          {form.formState.errors.allowedPlatforms && (
            <p className="text-xs mt-1.5 font-medium" data-testid="error-platforms" style={{ color: "hsl(var(--md-error))" }}>
              {form.formState.errors.allowedPlatforms.message}
            </p>
          )}
        </div>

        <div className="pb-4">
          <button
            type="submit"
            data-testid="button-save-category"
            className="md-btn-filled w-full h-12 rounded-2xl text-base"
            disabled={isPending}
          >
            {isPending ? "Сохранение…" : isEdit ? "Сохранить" : "Создать категорию"}
          </button>
        </div>
      </form>
    </div>
  );
}
