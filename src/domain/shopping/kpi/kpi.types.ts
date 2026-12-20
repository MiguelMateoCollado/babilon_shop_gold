import type { GroupedShoppingBlocks } from "../scoring/scoring.types";

export interface SurplusDistribution {
  readonly surplus: number;
  readonly savingsPercent: number;
  readonly debtPercent: number;
  readonly savingsAmount: number;
  readonly debtAmount: number;
}

export interface AccumulatedBabylonianImpact {
  readonly totalCycles: number;
  readonly accumulatedSavings: number;
  readonly accumulatedDebt: number;
  readonly totalAccumulatedSurplus: number;
}

export interface ShoppingCycleKpis {
  readonly surplusRatePercent: number;
  readonly vitalCoveragePercent: number;
  readonly isDeficientPurchase: boolean;
  readonly cartQualityScore: number;
  readonly vitalPressurePercent: number;
  readonly surplusDistribution: SurplusDistribution;
  readonly accumulatedImpact: AccumulatedBabylonianImpact;
}

export interface KpiCalculationInput {
  readonly budgetCap: number;
  readonly blocks: Pick<GroupedShoppingBlocks, "ALTA" | "MEDIA" | "BAJA">;
  readonly priceBufferPercent: number;
  readonly savingsPercent: number;
  readonly debtPercent: number;
  readonly history?: readonly SurplusDistribution[];
}