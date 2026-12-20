import { z } from "zod";
import { IMPACT_LEVELS, UNITS_OF_MEASURE } from "../shopping.constants";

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