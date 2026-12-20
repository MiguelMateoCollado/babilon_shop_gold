import { z } from "zod";
import {
  DEFAULT_SHOPPING_ITEM_STATUS,
  PRIORITY_BLOCKS,
  SHOPPING_ITEM_STATUSES,
} from "../shopping.constants";

export const COST_BENEFIT_SCORE_LIMITS = {
  MIN: 1,
  MAX: 10,
} as const;

export const ShoppingItemSchema = z.object({
  productId: z.string().uuid("El ID del producto debe ser un UUID válido"),
  netQuantity: z
    .number()
    .nonnegative("La cantidad neta a comprar no puede ser negativa"),
  unitPrice: z
    .number()
    .nonnegative("El precio unitario no puede ser negativo"),
  priority: z.enum(PRIORITY_BLOCKS),
  costBenefitScore: z
    .number()
    .min(
      COST_BENEFIT_SCORE_LIMITS.MIN,
      `La puntuación mínima es ${COST_BENEFIT_SCORE_LIMITS.MIN}`,
    )
    .max(
      COST_BENEFIT_SCORE_LIMITS.MAX,
      `La puntuación máxima es ${COST_BENEFIT_SCORE_LIMITS.MAX}`,
    ),
  status: z.enum(SHOPPING_ITEM_STATUSES).default(DEFAULT_SHOPPING_ITEM_STATUS),
});