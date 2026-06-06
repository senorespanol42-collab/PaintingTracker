import { useEffect } from "react";
import { useLocation, useParams } from "wouter";
import { ArrowLeft } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  useCreateCategory,
  useUpdateCategory,
  useGetCategory,
  getListCategoriesQueryKey,
  getGetCategoryQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { ALL_PLATFORMS, PLATFORM_LABELS, type Platform } from "@/lib/constants";

const schema = z.object({
  name: z.string().min(1, "Введите название категории"),
  allowedPlatforms: z.array(z.string()).min(1, "Выберите хотя бы одну платформу"),
});
type FormData = z.infer<typeof schema>;

export default function CategoryFormScreen() {
  const params = useParams<{ id?: string }>();
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const isEdit = !!params.id;

  const { data: category, isLoading } = useGetCategory(params.id!, {
    query: { enabled: isEdit, queryKey: getGetCategoryQueryKey(params.id!) },
  });

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", allowedPlatforms: [] },
  });

  useEffect(() => {
    if (category) {
      form.reset({ name: category.name, allowedPlatforms: category.allowedPlatforms });
    }
  }, [category]);

  const createCategory = useCreateCategory({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListCategoriesQueryKey() });
        toast({ title: "Категория создана" });
        navigate("/categories");
      },
      onError: () => toast({ title: "Ошибка при создании категории", variant: "destructive" }),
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
      onError: () => toast({ title: "Ошибка при обновлении категории", variant: "destructive" }),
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
    const current = form.getValues("allowedPlatforms");
    if (current.includes(p)) {
      form.setValue("allowedPlatforms", current.filter((x) => x !== p), { shouldValidate: true });
    } else {
      form.setValue("allowedPlatforms", [...current, p], { shouldValidate: true });
    }
  };

  if (isEdit && isLoading) {
    return (
      <div className="p-4 space-y-4">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-3 px-4 py-3 border-b border-border bg-card">
        <button data-testid="button-back" onClick={() => navigate("/categories")} className="p-1">
          <ArrowLeft size={20} />
        </button>
        <h1 className="font-semibold text-lg">{isEdit ? "Редактировать категорию" : "Новая категория"}</h1>
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)} className="flex-1 overflow-y-auto p-4 space-y-5 pb-8">
        <div className="space-y-1.5">
          <Label htmlFor="name">Название категории</Label>
          <Input
            id="name"
            data-testid="input-category-name"
            placeholder="Например: Картины"
            {...form.register("name")}
          />
          {form.formState.errors.name && (
            <p className="text-xs text-destructive" data-testid="error-category-name">
              {form.formState.errors.name.message}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label>Платформы для публикации</Label>
          <div className="space-y-2">
            {ALL_PLATFORMS.map((p) => (
              <div key={p} className="flex items-center gap-3 p-3 bg-secondary/50 rounded-lg">
                <Checkbox
                  id={`platform-${p}`}
                  data-testid={`checkbox-platform-${p}`}
                  checked={platforms.includes(p)}
                  onCheckedChange={() => togglePlatform(p)}
                />
                <Label htmlFor={`platform-${p}`} className="font-normal cursor-pointer">
                  {PLATFORM_LABELS[p]}
                </Label>
              </div>
            ))}
          </div>
          {form.formState.errors.allowedPlatforms && (
            <p className="text-xs text-destructive" data-testid="error-platforms">
              {form.formState.errors.allowedPlatforms.message}
            </p>
          )}
        </div>

        <Button
          type="submit"
          data-testid="button-save-category"
          className="w-full"
          disabled={isPending}
        >
          {isPending ? "Сохранение..." : isEdit ? "Сохранить" : "Создать категорию"}
        </Button>
      </form>
    </div>
  );
}
