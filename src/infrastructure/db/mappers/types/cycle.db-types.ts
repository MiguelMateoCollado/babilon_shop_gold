import type {
  CascadeStatus,
  DeficitStrategy,
  PriorityBlock,
  ShoppingItemStatus,
} from "../../../../domain/shopping/shopping.types";
import type { NewCycleItemRow } from "../../schema/cycle-items.table";
import type { NewCycleRow } from "../../schema/cycles.table";

export interface PersistedCycleItem {
  readonly id: string;
  readonly cycleId: string;
  readonly productId: string;
  readonly productName: string;
  readonly functionalCategory: string;
  readonly priority: PriorityBlock;
  readonly netQuantity: number;
  readonly unitPrice: number;
  readonly totalCost: number;
  readonly costBenefitScore: number;
  readonly status: ShoppingItemStatus;
  readonly isPurchased: boolean;
  readonly purchasedAt: Date | null;
}

export interface PersistedShoppingCycle {
  readonly id: string;
  readonly cycleStartDate: Date;
  readonly budgetCap: number;
  readonly horizonDays: number;
  readonly priceBufferPercent: number;
  readonly savingsPercent: number;
  readonly debtPercent: number;
  readonly deficitStrategy: DeficitStrategy;
  readonly finalStatus: CascadeStatus;
  readonly totalAllocated: number;
  readonly surplus: number;
  readonly savingsAmount: number;
  readonly debtAmount: number;
  readonly vitalCoveragePercent: number;
  readonly vitalPressurePercent: number;
  readonly cartQualityScore: number;
  readonly createdAt: Date;
  readonly items?: readonly PersistedCycleItem[];
}

export interface CycleInsertPayload {
  readonly cycle: NewCycleRow;
  readonly items: readonly NewCycleItemRow[];
}
