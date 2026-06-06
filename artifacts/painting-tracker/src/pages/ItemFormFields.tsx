import { UseFormReturn } from "react-hook-form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { ImagePicker } from "@/components/ImagePicker";
import { useListCategories } from "@workspace/api-client-react";
import { STATUS_LABELS, type ItemStatus } from "@/lib/constants";
import { type ItemFormData } from "./itemFormSchema";

const STATUSES: ItemStatus[] = ["on-sale", "sold", "finished"];

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-xs font-bold uppercase tracking-widest mb-1.5" style={{ color: "hsl(var(--md-on-surface-variant))" }}>
      {children}
    </p>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-xs mt-1 font-medium" style={{ color: "hsl(var(--md-error))" }}>{message}</p>;
}

function MdInput({ label, error, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string }) {
  return (
    <div>
      <FieldLabel>{label}</FieldLabel>
      <div className="relative">
        <input
          {...props}
          className={`w-full h-14 px-4 rounded-2xl text-sm font-medium outline-none transition-all border-2
            focus:border-[hsl(var(--md-primary))]
            ${error ? "border-[hsl(var(--md-error))]" : "border-transparent"}`}
          style={{
            background: "hsl(var(--md-surface-variant))",
            color: "hsl(var(--md-on-surface))",
            borderColor: error ? "hsl(var(--md-error))" : undefined,
          }}
          onFocus={(e) => {
            e.currentTarget.style.borderColor = "hsl(218 91% 48%)";
            props.onFocus?.(e);
          }}
          onBlur={(e) => {
            if (!error) e.currentTarget.style.borderColor = "transparent";
            props.onBlur?.(e);
          }}
        />
      </div>
      <FieldError message={error} />
    </div>
  );
}

interface ItemFormFieldsProps {
  form: UseFormReturn<ItemFormData>;
  existingImageUrl?: string | null;
  disableStatus?: boolean;
}

export function ItemFormFields({ form, existingImageUrl, disableStatus }: ItemFormFieldsProps) {
  const { data: categories, isLoading: loadingCategories } = useListCategories();

  return (
    <div className="space-y-5">
      {/* Photo first — most visual */}
      <div>
        <FieldLabel>Фотография</FieldLabel>
        <ImagePicker
          value={form.watch("imageBase64")}
          existingImageUrl={existingImageUrl}
          onChange={(v) => form.setValue("imageBase64", v)}
        />
      </div>

      <MdInput
        label="Название *"
        placeholder="Название работы"
        data-testid="input-item-name"
        error={form.formState.errors.name?.message}
        {...form.register("name")}
      />

      <MdInput
        label="Цена (₽) *"
        type="number"
        inputMode="decimal"
        placeholder="0"
        min={1}
        step={0.01}
        data-testid="input-item-price"
        error={form.formState.errors.price?.message}
        {...form.register("price")}
      />

      <div>
        <FieldLabel>Категория *</FieldLabel>
        {loadingCategories ? (
          <Skeleton className="h-14 w-full rounded-2xl" />
        ) : (
          <Select
            value={form.watch("categoryId")}
            onValueChange={(v) => form.setValue("categoryId", v, { shouldValidate: true })}
          >
            <SelectTrigger
              data-testid="select-category"
              className="h-14 rounded-2xl border-none font-medium text-sm"
              style={{ background: "hsl(var(--md-surface-variant))", color: "hsl(var(--md-on-surface))" }}
            >
              <SelectValue placeholder="Выберите категорию" />
            </SelectTrigger>
            <SelectContent className="rounded-2xl">
              {categories?.map((cat) => (
                <SelectItem key={cat.id} value={cat.id} data-testid={`option-category-${cat.id}`}>
                  {cat.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        <FieldError message={form.formState.errors.categoryId?.message} />
      </div>

      <div>
        <FieldLabel>Статус</FieldLabel>
        <Select
          value={form.watch("status")}
          onValueChange={(v) => form.setValue("status", v as ItemStatus, { shouldValidate: true })}
          disabled={disableStatus}
        >
          <SelectTrigger
            data-testid="select-status"
            className="h-14 rounded-2xl border-none font-medium text-sm"
            style={{ background: "hsl(var(--md-surface-variant))", color: "hsl(var(--md-on-surface))" }}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="rounded-2xl">
            {STATUSES.map((s) => (
              <SelectItem key={s} value={s} data-testid={`option-status-${s}`}>{STATUS_LABELS[s]}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <MdInput
        label="Место / галерея"
        placeholder="Галерея или место хранения"
        data-testid="input-item-gallery"
        {...form.register("gallery")}
      />
    </div>
  );
}
