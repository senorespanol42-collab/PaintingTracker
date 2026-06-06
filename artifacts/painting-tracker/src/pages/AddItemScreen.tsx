import { useLocation } from "wouter";
import { ArrowLeft } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useCreateItem, getListItemsQueryKey, getGetStatsSummaryQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { ItemFormFields, itemFormSchema, type ItemFormData } from "./ItemFormFields";

export default function AddItemScreen() {
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const form = useForm<ItemFormData>({
    resolver: zodResolver(itemFormSchema),
    defaultValues: { name: "", price: "", gallery: "", status: "on-sale", categoryId: "", imageBase64: null },
  });

  const createItem = useCreateItem({
    mutation: {
      onSuccess: (item) => {
        queryClient.invalidateQueries({ queryKey: getListItemsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetStatsSummaryQueryKey() });
        toast({ title: "Работа добавлена" });
        navigate(`/items/${item.id}`);
      },
      onError: () => toast({ title: "Ошибка при создании работы", variant: "destructive" }),
    },
  });

  const onSubmit = (data: ItemFormData) => {
    createItem.mutate({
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

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-3 px-4 py-3 border-b border-border bg-card">
        <button data-testid="button-back" onClick={() => navigate("/")} className="p-1">
          <ArrowLeft size={20} />
        </button>
        <h1 className="font-semibold text-lg">Новая работа</h1>
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)} className="flex-1 overflow-y-auto p-4 pb-8">
        <ItemFormFields form={form} />
        <div className="mt-6">
          <Button
            type="submit"
            data-testid="button-save-item"
            className="w-full"
            disabled={createItem.isPending}
          >
            {createItem.isPending ? "Сохранение..." : "Добавить работу"}
          </Button>
        </div>
      </form>
    </div>
  );
}
