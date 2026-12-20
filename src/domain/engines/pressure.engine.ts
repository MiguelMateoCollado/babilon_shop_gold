import { DIAGNOSTIC_THRESHOLDS } from "../shopping.constants";
import type { PriorityBlock } from "../shopping.types";
import {
  applyPriceBuffer,
  calculatePercentageOf,
  divideMoney,
  isGreaterThan,
  sumMoney,
} from "../utils/money.utils";
import type {
  GroupedShoppingBlocks,
  ScoredShoppingItem,
} from "./scoring.engine";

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

const analyzeBlockPressure = (
  block: PriorityBlock,
  items: readonly ScoredShoppingItem[],
  budgetCap: number,
  priceBufferPercent: number,
): BlockPressureDiagnostic => {
  const baseCost = sumMoney(items.map((item) => item.totalCost));
  const projectedCost = applyPriceBuffer(baseCost, priceBufferPercent);
  const weightOfBudgetPercent = calculatePercentageOf(projectedCost, budgetCap);

  const averageCostBenefitDensity =
    items.length === 0
      ? 0
      : divideMoney(
          sumMoney(items.map((item) => item.costBenefitScore)),
          items.length,
        );

  const itemsByCostDesc = [...items].sort((a, b) => b.totalCost - a.totalCost);

  const paretoAnchors: ParetoAnchorItem[] = itemsByCostDesc
    .map((item) => {
      const shareOfBlockPercent = calculatePercentageOf(
        item.totalCost,
        baseCost,
      );
      return {
        productId: item.productId,
        productName: item.productName,
        block,
        totalCost: item.totalCost,
        shareOfBlockPercent,
      };
    })
    .filter((entry) =>
      isGreaterThan(
        entry.shareOfBlockPercent,
        DIAGNOSTIC_THRESHOLDS.PARETO_ANCHOR_PERCENT,
      ),
    );

  return {
    block,
    itemCount: items.length,
    projectedCost,
    weightOfBudgetPercent,
    averageCostBenefitDensity,
    paretoAnchors,
  };
};

export const diagnoseBudgetPressure = (
  budgetCap: number,
  blocks: Pick<GroupedShoppingBlocks, "ALTA" | "MEDIA" | "BAJA">,
  priceBufferPercent: number = 0,
): PressureDiagnosticResult => {
  const alta = analyzeBlockPressure(
    "ALTA",
    blocks.ALTA,
    budgetCap,
    priceBufferPercent,
  );
  const media = analyzeBlockPressure(
    "MEDIA",
    blocks.MEDIA,
    budgetCap,
    priceBufferPercent,
  );
  const baja = analyzeBlockPressure(
    "BAJA",
    blocks.BAJA,
    budgetCap,
    priceBufferPercent,
  );

  const vitalPressurePercent = alta.weightOfBudgetPercent;
  const hasVitalCompressionAlert = isGreaterThan(
    vitalPressurePercent,
    DIAGNOSTIC_THRESHOLDS.VITAL_PRESSURE_ALERT_PERCENT,
  );

  return {
    budgetCap,
    priceBufferPercent,
    vitalPressurePercent,
    hasVitalCompressionAlert,
    blocks: {
      ALTA: alta,
      MEDIA: media,
      BAJA: baja,
    },
    allParetoAnchors: [
      ...alta.paretoAnchors,
      ...media.paretoAnchors,
      ...baja.paretoAnchors,
    ],
  };
};