import { z } from "zod";

export const itemFormSchema = z.object({
  name:        z.string().min(1, "Введите название"),
  price:       z.string().refine((v) => !isNaN(parseFloat(v)) && parseFloat(v) > 0, "Введите положительную цену"),
  gallery:     z.string().optional(),
  status:      z.enum(["on-sale", "sold", "finished"]),
  categoryId:  z.string().min(1, "Выберите категорию"),
  imageBase64: z.string().optional().nullable(),
});

export type ItemFormData = z.infer<typeof itemFormSchema>;
