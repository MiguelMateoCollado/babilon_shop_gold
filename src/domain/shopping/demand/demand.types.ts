import type { Product } from "../shopping.types";

export interface DemandCalculationItem {
  readonly product: Product;
  readonly grossDemand: number;
  readonly usefulInventory: number;
  readonly netQuantity: number;
  readonly coveragePercent: number;
  readonly isCoveredByInventory: boolean;
}