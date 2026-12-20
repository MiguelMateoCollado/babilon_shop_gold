import { z } from "zod";
import {
  COST_BENEFIT_SCORE_LIMITS,
  DEFAULT_DEFICIT_STRATEGY,
  DEFAULT_SHOPPING_ITEM_STATUS,
  DEFICIT_STRATEGIES,
  IMPACT_LEVELS,
  PRICE_BUFFER_LIMITS,
  PRIORITY_BLOCKS,
  SHOPPING_ITEM_STATUSES,
  SURPLUS_DISTRIBUTION_LIMITS,
  UNITS_OF_MEASURE,
} from "../shopping.constants";

export const ShoppingCycleInputSchema = z
  .object({
    budgetCap: z
      .number()
      .positive("El techo presupuestario debe ser mayor a 0"),
    horizonDays: z
      .number()
      .int("El horizonte debe ser un número entero de días")
      .positive("El horizonte debe ser al menos 1 día"),
    priceBufferPercent: z
      .number()
      .min(
        PRICE_BUFFER_LIMITS.MIN_PERCENT,
        `El margen de variación mínimo es ${PRICE_BUFFER_LIMITS.MIN_PERCENT}%`,
      )
      .max(
        PRICE_BUFFER_LIMITS.MAX_PERCENT,
        `El margen de variación máximo es ${PRICE_BUFFER_LIMITS.MAX_PERCENT}%`,
      )
      .default(PRICE_BUFFER_LIMITS.DEFAULT_PERCENT),
    savingsPercent: z
      .number()
      .min(
        SURPLUS_DISTRIBUTION_LIMITS.MIN_PERCENT,
        "El % de ahorro no puede ser negativo",
      )
      .max(
        SURPLUS_DISTRIBUTION_LIMITS.MAX_PERCENT,
        "El % de ahorro no puede superar 100%",
      ),
    debtPercent: z
      .number()
      .min(
        SURPLUS_DISTRIBUTION_LIMITS.MIN_PERCENT,
        "El % de deuda no puede ser negativo",
      )
      .max(
        SURPLUS_DISTRIBUTION_LIMITS.MAX_PERCENT,
        "El % de deuda no puede superar 100%",
      ),
    deficitStrategy: z
      .enum(DEFICIT_STRATEGIES)
      .default(DEFAULT_DEFICIT_STRATEGY),
    cycleStartDate: z.coerce.date().optional(),
  })
  .refine(
    (data) =>
      data.savingsPercent + data.debtPercent ===
      SURPLUS_DISTRIBUTION_LIMITS.REQUIRED_TOTAL_PERCENT,
    {
      message: "La suma de % Ahorro y % Deuda debe ser exactamente 100%",
      path: ["savingsPercent"],
    },
  );

export const ProductSchema = z.object({
  id: z.string().uuid("El ID del producto debe ser un UUID válido"),
  name: z.string().trim().min(1, "El nombre del producto no puede estar vacío"),
  functionalCategory: z
    .string()
    .trim()
    .min(1, "La categoría funcional es obligatoria"),
  unitOfMeasure: z.enum(UNITS_OF_MEASURE),
  unitPrice: z
    .number()
    .nonnegative("El precio unitario no puede ser negativo"),
  yieldDays: z
    .number()
    .positive("El rendimiento en días debe ser mayor a 0"),
  impactLevel: z.enum(IMPACT_LEVELS).default("OPERATIVO"),
});

export const InventoryItemSchema = z.object({
  productId: z.string().uuid("El ID del producto debe ser un UUID válido"),
  currentQuantity: z
    .number()
    .nonnegative("La cantidad en inventario no puede ser negativa"),
  expirationDate: z.coerce.date().optional(),
});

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