import { z } from "zod";

export const InventoryItemSchema = z.object({
  productId: z.string().uuid("El ID del producto debe ser un UUID válido"),
  currentQuantity: z
    .number()
    .nonnegative("La cantidad en inventario no puede ser negativa"),
  expirationDate: z.coerce.date().optional(),
});