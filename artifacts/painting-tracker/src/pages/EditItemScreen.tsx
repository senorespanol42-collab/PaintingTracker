import { useEffect } from "react";
import { useLocation, useParams } from "wouter";
import { ArrowLeft } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  useGetItem,
  useUpdateItem,
  getListItemsQueryKey,
  getGetItemQueryKey,
  getGetStatsSummaryQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { ItemFormFields, itemFormSchema, type ItemFormData } from "./ItemFormFields";

export default function EditItemScreen() {
  const params = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: item, isLoading } = useGetItem(params.id, {
    query: { enabled: !!params.id, queryKey: getGetItemQueryKey(params.id) },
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
      onError: () => toast({ title: "Ошибка при обновлении работы", variant: "destructive" }),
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
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-3 px-4 py-3 border-b border-border bg-card">
        <button data-testid="button-back" onClick={() => navigate(`/items/${params.id}`)} className="p-1">
          <ArrowLeft size={20} />
        </button>
        <h1 className="font-semibold text-lg">Редактировать</h1>
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)} className="flex-1 overflow-y-auto p-4 pb-8">
        <ItemFormFields
          form={form}
          existingImageUrl={item?.imageUrl}
          disableStatus={item?.status === "finished"}
        />
        <div className="mt-6">
          <Button
            type="submit"
            data-testid="button-save-item"
            className="w-full"
            disabled={updateItem.isPending}
          >
            {updateItem.isPending ? "Сохранение..." : "Сохранить изменения"}
          </Button>
        </div>
      </form>
    </div>
  );
}
