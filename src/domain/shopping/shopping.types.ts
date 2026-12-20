import type { z } from "zod";
import type {
  CASCADE_STATUSES,
  DEFICIT_STRATEGIES,
  IMPACT_LEVELS,
  PRIORITY_BLOCKS,
  SHOPPING_ITEM_STATUSES,
  UNITS_OF_MEASURE,
} from "./shopping.constants";
import type { ShoppingCycleInputSchema } from "./schemas/cycle.schema";
import type { InventoryItemSchema } from "./schemas/inventory.schema";
import type { ProductSchema } from "./schemas/product.schema";
import type { ShoppingItemSchema } from "./schemas/shopping-item.schema";

export type PriorityBlock = (typeof PRIORITY_BLOCKS)[number];
export type UnitOfMeasure = (typeof UNITS_OF_MEASURE)[number];
export type ImpactLevel = (typeof IMPACT_LEVELS)[number];
export type ShoppingItemStatus = (typeof SHOPPING_ITEM_STATUSES)[number];
export type DeficitStrategy = (typeof DEFICIT_STRATEGIES)[number];
export type CascadeStatus = (typeof CASCADE_STATUSES)[number];

export type ShoppingCycleInput = z.infer<typeof ShoppingCycleInputSchema>;
export type Product = z.infer<typeof ProductSchema>;
export type InventoryItem = z.infer<typeof InventoryItemSchema>;
export type ShoppingItem = z.infer<typeof ShoppingItemSchema>;