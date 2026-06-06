import { useEffect } from "react";
import { useLocation, useParams } from "wouter";
import { ArrowLeft } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  useGetItem, useUpdateItem,
  getListItemsQueryKey, getGetItemQueryKey, getGetStatsSummaryQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { ItemFormFields } from "./ItemFormFields";
import { itemFormSchema, type ItemFormData } from "./itemFormSchema";

export default function EditItemScreen() {
  const params      = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const queryClient  = useQueryClient();
  const { toast }    = useToast();

  const { data: item, isLoading } = useGetItem(params.id, {
    query: { queryKey: getGetItemQueryKey(params.id) },
  });

  const form = useForm<ItemFormData>({
    resolver: zodResolver(itemFormSchema),
    defaultValues: { name: "", price: "", gallery: "", status: "on-sale", categoryId: "", imageBase64: null },
  });

  useEffect(() => {
    if (item) {
      form.reset({
        name: item.name,
        price: String(item.price),
        gallery: item.gallery ?? "",
        status: item.status as "on-sale" | "sold" | "finished",
        categoryId: item.categoryId,
        imageBase64: null,
      });
    }
  }, [item]);

  const updateItem = useUpdateItem({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListItemsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetItemQueryKey(params.id) });
        queryClient.invalidateQueries({ queryKey: getGetStatsSummaryQueryKey() });
        toast({ title: "Работа обновлена" });
        navigate(`/items/${params.id}`);
      },
      onError: () => toast({ title: "Ошибка при обновлении", variant: "destructive" }),
    },
  });

  const onSubmit = (data: ItemFormData) => {
    updateItem.mutate({
      id: params.id,
      data: {
        name: data.name,
        price: parseFloat(data.price),
        gallery: data.gallery || undefined,
        status: data.status,
        categoryId: data.categoryId,
        imageBase64: data.imageBase64 || undefined,
      },
    });
  };

  if (isLoading) {
    return (
      <div className="p-4 space-y-4">
        <Skeleton className="h-14 w-full rounded-2xl" />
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
          onClick={() => navigate(`/items/${params.id}`)}
          className="w-10 h-10 flex items-center justify-center rounded-full md-ripple flex-shrink-0"
          style={{ color: "hsl(var(--md-on-surface-variant))" }}
        >
          <ArrowLeft size={22} />
        </button>
        <h1 className="font-semibold text-lg px-1 flex-1" style={{ color: "hsl(var(--md-on-surface))" }}>
          Редактировать
        </h1>
      </div>
      <div className="h-px flex-shrink-0" style={{ background: "hsl(var(--md-outline-variant))" }} />

      <form onSubmit={form.handleSubmit(onSubmit)} className="flex-1 overflow-y-auto scrollbar-thin p-4">
        <ItemFormFields
          form={form}
          existingImageUrl={item?.imageUrl}
          disableStatus={item?.status === "finished"}
        />

        <div className="pt-6 pb-4">
          <button
            type="submit"
            data-testid="button-save-item"
            className="md-btn-filled w-full h-12 rounded-2xl text-base"
            disabled={updateItem.isPending}
          >
            {updateItem.isPending ? "Сохранение…" : "Сохранить изменения"}
          </button>
        </div>
      </form>
    </div>
  );
}
