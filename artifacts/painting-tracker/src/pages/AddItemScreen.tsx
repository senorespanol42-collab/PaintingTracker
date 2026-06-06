import { useLocation } from "wouter";
import { ArrowLeft } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useCreateItem, getListItemsQueryKey, getGetStatsSummaryQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { ItemFormFields } from "./ItemFormFields";
import { itemFormSchema, type ItemFormData } from "./itemFormSchema";

export default function AddItemScreen() {
  const [, navigate] = useLocation();
  const queryClient  = useQueryClient();
  const { toast }    = useToast();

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
    <div className="flex flex-col h-full overflow-hidden">
      {/* Top Bar */}
      <div
        className="flex-shrink-0 flex items-center gap-1 px-2 h-14"
        style={{ background: "hsl(var(--md-surface-2))" }}
      >
        <button
          data-testid="button-back"
          onClick={() => navigate("/")}
          className="w-10 h-10 flex items-center justify-center rounded-full md-ripple flex-shrink-0"
          style={{ color: "hsl(var(--md-on-surface-variant))" }}
        >
          <ArrowLeft size={22} />
        </button>
        <h1 className="font-semibold text-lg px-1 flex-1" style={{ color: "hsl(var(--md-on-surface))" }}>
          Новая работа
        </h1>
      </div>
      <div className="h-px flex-shrink-0" style={{ background: "hsl(var(--md-outline-variant))" }} />

      <form onSubmit={form.handleSubmit(onSubmit)} className="flex-1 overflow-y-auto scrollbar-thin p-4 space-y-0">
        <ItemFormFields form={form} />

        <div className="pt-6 pb-4">
          <button
            type="submit"
            data-testid="button-save-item"
            className="md-btn-filled w-full h-12 rounded-2xl text-base"
            disabled={createItem.isPending}
          >
            {createItem.isPending ? "Сохранение…" : "Добавить работу"}
          </button>
        </div>
      </form>
    </div>
  );
}
