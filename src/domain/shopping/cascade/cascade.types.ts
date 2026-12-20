import type { CascadeStatus, PriorityBlock } from "../shopping.types";
import type { ScoredShoppingItem } from "../scoring/scoring.types";

export interface BlockCostBreakdown {
  readonly baseCost: number;
  readonly projectedCost: number;
}

export interface BlocksCostProjection {
  readonly priceBufferPercent: number;
  readonly ALTA: BlockCostBreakdown;
  readonly MEDIA: BlockCostBreakdown;
  readonly BAJA: BlockCostBreakdown;
  readonly totalBaseCost: number;
  readonly totalProjectedCost: number;
}

export interface BlockCascadeAllocation {
  readonly block: PriorityBlock;
  readonly requiredCost: number;
  readonly allocatedBudget: number;
  readonly deficit: number;
  readonly remainingAfterBlock: number;
  readonly fullyCovered: boolean;
  readonly coveredItems: readonly ScoredShoppingItem[];
  readonly uncoveredItems: readonly ScoredShoppingItem[];
  readonly cutoffItem: ScoredShoppingItem | null;
}

export interface CascadeResult {
  readonly budgetCap: number;
  readonly priceBufferPercent: number;
  readonly status: CascadeStatus;
  readonly costs: BlocksCostProjection;
  readonly allocations: {
    readonly ALTA: BlockCascadeAllocation;
    readonly MEDIA: BlockCascadeAllocation;
    readonly BAJA: BlockCascadeAllocation;
  };
  readonly totalAllocated: number;
  readonly totalDeficit: number;
  readonly surplus: number;
  readonly cutoffBlock: PriorityBlock | null;
  readonly cutoffItem: ScoredShoppingItem | null;
}