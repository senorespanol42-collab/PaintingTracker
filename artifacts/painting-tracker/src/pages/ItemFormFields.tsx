import { UseFormReturn } from "react-hook-form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { ImagePicker } from "@/components/ImagePicker";
import { useListCategories } from "@workspace/api-client-react";
import { STATUS_LABELS, type ItemStatus } from "@/lib/constants";
import { z } from "zod";

export const itemFormSchema = z.object({
  name: z.string().min(1, "Введите название"),
  price: z.string().refine((v) => !isNaN(parseFloat(v)) && parseFloat(v) > 0, "Введите положительную цену"),
  gallery: z.string().optional(),
  status: z.enum(["on-sale", "sold", "finished"]),
  categoryId: z.string().min(1, "Выберите категорию"),
  imageBase64: z.string().optional().nullable(),
});
export type ItemFormData = z.infer<typeof itemFormSchema>;

const STATUSES: ItemStatus[] = ["on-sale", "sold", "finished"];

interface ItemFormFieldsProps {
  form: UseFormReturn<ItemFormData>;
  existingImageUrl?: string | null;
  disableStatus?: boolean;
}

export function ItemFormFields({ form, existingImageUrl, disableStatus }: ItemFormFieldsProps) {
  const { data: categories, isLoading: loadingCategories } = useListCategories();

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="name">Название *</Label>
        <Input
          id="name"
          data-testid="input-item-name"
          placeholder="Название работы"
          {...form.register("name")}
        />
        {form.formState.errors.name && (
          <p className="text-xs text-destructive">{form.formState.errors.name.message}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="price">Цена (₽) *</Label>
        <Input
          id="price"
          data-testid="input-item-price"
          type="number"
          inputMode="decimal"
          placeholder="0"
          min={1}
          step={0.01}
          {...form.register("price")}
        />
        {form.formState.errors.price && (
          <p className="text-xs text-destructive">{form.formState.errors.price.message}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label>Категория *</Label>
        {loadingCategories ? (
          <Skeleton className="h-10 w-full rounded-md" />
        ) : (
          <Select
            value={form.watch("categoryId")}
            onValueChange={(v) => form.setValue("categoryId", v, { shouldValidate: true })}
          >
            <SelectTrigger data-testid="select-category">
              <SelectValue placeholder="Выберите категорию" />
            </SelectTrigger>
            <SelectContent>
              {categories?.map((cat) => (
                <SelectItem key={cat.id} value={cat.id} data-testid={`option-category-${cat.id}`}>
                  {cat.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        {form.formState.errors.categoryId && (
          <p className="text-xs text-destructive">{form.formState.errors.categoryId.message}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label>Статус</Label>
        <Select
          value={form.watch("status")}
          onValueChange={(v) => form.setValue("status", v as ItemStatus, { shouldValidate: true })}
          disabled={disableStatus}
        >
          <SelectTrigger data-testid="select-status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {STATUSES.map((s) => (
              <SelectItem key={s} value={s} data-testid={`option-status-${s}`}>
                {STATUS_LABELS[s]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="gallery">Место размещения</Label>
        <Input
          id="gallery"
          data-testid="input-item-gallery"
          placeholder="Галерея или место хранения"
          {...form.register("gallery")}
        />
      </div>

      <div className="space-y-1.5">
        <Label>Фотография</Label>
        <ImagePicker
          value={form.watch("imageBase64")}
          existingImageUrl={existingImageUrl}
          onChange={(v) => form.setValue("imageBase64", v)}
        />
      </div>
    </div>
  );
}
