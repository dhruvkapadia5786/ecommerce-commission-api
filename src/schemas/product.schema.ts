import { z } from "zod";

const priceSchema = z.coerce.number().positive().finite();
export const createProductSchema = z.object({ name: z.string().trim().min(1).max(200), description: z.string().trim().max(1000).nullable().optional(), category: z.string().trim().min(1).max(100), basePrice: priceSchema, stock: z.coerce.number().int().min(0) }).strict();
export const updateProductSchema = createProductSchema.partial().refine((value) => Object.keys(value).length > 0, "At least one field is required");
export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
