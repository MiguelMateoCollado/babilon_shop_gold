import { isGreaterThan } from "../../shared/money/money.comparisons";
import { divideMoney, sumMoney } from "../../shared/money/money.operations";
import {
  applyPriceBuffer,
  calculatePercentageOf,
} from "../../shared/money/money.percentages";
import type {
  GroupedShoppingBlocks,
  ScoredShoppingItem,
} from "../scoring/scoring.types";
import type { PriorityBlock } from "../shopping.types";
import { PRESSURE_THRESHOLDS } from "./pressure.constants";
import type {
  BlockPressureDiagnostic,
  ParetoAnchorItem,
  PressureDiagnosticResult,
} from "./pressure.types";

const calculateAverageDensity = (
  items: readonly ScoredShoppingItem[],
): number => {
  if (items.length === 0) {
    return 0;
  }

  return divideMoney(
    sumMoney(items.map((item) => item.costBenefitScore)),
    items.length,
  );
};

const extractParetoAnchors = (
  block: PriorityBlock,
  items: readonly ScoredShoppingItem[],
  blockBaseCost: number,
): readonly ParetoAnchorItem[] =>
  [...items]
    .sort((a, b) => b.totalCost - a.totalCost)
    .map((item) => ({
      productId: item.productId,
      productName: item.productName,
      block,
      totalCost: item.totalCost,
      shareOfBlockPercent: calculatePercentageOf(item.totalCost, blockBaseCost),
    }))
    .filter((entry) =>
      isGreaterThan(
        entry.shareOfBlockPercent,
        PRESSURE_THRESHOLDS.PARETO_ANCHOR_PERCENT,
      ),
    );

const mapBlockToPressureDiagnostic = (
  block: PriorityBlock,
  items: readonly ScoredShoppingItem[],
  budgetCap: number,
  priceBufferPercent: number,
): BlockPressureDiagnostic => {
  const baseCost = sumMoney(items.map((item) => item.totalCost));
  const projectedCost = applyPriceBuffer(baseCost, priceBufferPercent);

  return {
    block,
    itemCount: items.length,
    projectedCost,
    weightOfBudgetPercent: calculatePercentageOf(projectedCost, budgetCap),
    averageCostBenefitDensity: calculateAverageDensity(items),
    paretoAnchors: extractParetoAnchors(block, items, baseCost),
  };
};

export const mapBlocksToPressureDiagnostic = (
  budgetCap: number,
  blocks: Pick<GroupedShoppingBlocks, "ALTA" | "MEDIA" | "BAJA">,
  priceBufferPercent: number = 0,
): PressureDiagnosticResult => {
  const ALTA = mapBlockToPressureDiagnostic(
    "ALTA",
    blocks.ALTA,
    budgetCap,
    priceBufferPercent,
  );
  const MEDIA = mapBlockToPressureDiagnostic(
    "MEDIA",
    blocks.MEDIA,
    budgetCap,
    priceBufferPercent,
  );
  const BAJA = mapBlockToPressureDiagnostic(
    "BAJA",
    blocks.BAJA,
    budgetCap,
    priceBufferPercent,
  );

  const vitalPressurePercent = ALTA.weightOfBudgetPercent;

  return {
    budgetCap,
    priceBufferPercent,
    vitalPressurePercent,
    hasVitalCompressionAlert: isGreaterThan(
      vitalPressurePercent,
      PRESSURE_THRESHOLDS.VITAL_COMPRESSION_ALERT_PERCENT,
    ),
    blocks: { ALTA, MEDIA, BAJA },
    allParetoAnchors: [
      ...ALTA.paretoAnchors,
      ...MEDIA.paretoAnchors,
      ...BAJA.paretoAnchors,
    ],
  };
};