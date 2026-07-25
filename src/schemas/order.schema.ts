import { z } from "zod";

export const createOrderSchema = z.object({
  items: z.array(z.object({ productId: z.string().uuid(), quantity: z.coerce.number().int().positive() }).strict()).min(1).max(100),
}).strict().refine((value) => new Set(value.items.map((item) => item.productId)).size === value.items.length, "Duplicate product IDs are not allowed");

export const updateOrderStatusSchema = z.object({ status: z.enum(["PENDING", "CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"]) }).strict();
export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;
