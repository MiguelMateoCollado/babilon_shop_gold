import type { DemandCalculationItem } from "../demand/demand.types";
import type { PriorityBlock, ShoppingItem } from "../shopping.types";

export interface ScoredShoppingItem extends ShoppingItem {
  readonly productName: string;
  readonly functionalCategory: string;
  readonly yieldDays: number;
  readonly dailyCost: number;
  readonly totalCost: number;
  readonly coveragePercent: number;
}

export interface GroupedShoppingBlocks {
  readonly ALTA: readonly ScoredShoppingItem[];
  readonly MEDIA: readonly ScoredShoppingItem[];
  readonly BAJA: readonly ScoredShoppingItem[];
  readonly coveredByInventory: readonly DemandCalculationItem[];
}

export interface ScoringOptions {
  readonly costDailyReference?: number;
  readonly priorityOverrides?: Readonly<Record<string, PriorityBlock>>;
}