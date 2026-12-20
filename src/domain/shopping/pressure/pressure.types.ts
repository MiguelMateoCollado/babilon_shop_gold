import type { PriorityBlock } from "../shopping.types";

export interface ParetoAnchorItem {
  readonly productId: string;
  readonly productName: string;
  readonly block: PriorityBlock;
  readonly totalCost: number;
  readonly shareOfBlockPercent: number;
}

export interface BlockPressureDiagnostic {
  readonly block: PriorityBlock;
  readonly itemCount: number;
  readonly projectedCost: number;
  readonly weightOfBudgetPercent: number;
  readonly averageCostBenefitDensity: number;
  readonly paretoAnchors: readonly ParetoAnchorItem[];
}

export interface PressureDiagnosticResult {
  readonly budgetCap: number;
  readonly priceBufferPercent: number;
  readonly vitalPressurePercent: number;
  readonly hasVitalCompressionAlert: boolean;
  readonly blocks: {
    readonly ALTA: BlockPressureDiagnostic;
    readonly MEDIA: BlockPressureDiagnostic;
    readonly BAJA: BlockPressureDiagnostic;
  };
  readonly allParetoAnchors: readonly ParetoAnchorItem[];
}