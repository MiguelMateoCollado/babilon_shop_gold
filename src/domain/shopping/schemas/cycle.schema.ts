import { z } from "zod";
import {
  DEFAULT_DEFICIT_STRATEGY,
  DEFICIT_STRATEGIES,
} from "../shopping.constants";

export const PRICE_BUFFER_LIMITS = {
  MIN_PERCENT: 0,
  MAX_PERCENT: 5,
  DEFAULT_PERCENT: 3,
} as const;

export const SURPLUS_DISTRIBUTION_LIMITS = {
  MIN_PERCENT: 0,
  MAX_PERCENT: 100,
  REQUIRED_TOTAL_PERCENT: 100,
} as const;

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