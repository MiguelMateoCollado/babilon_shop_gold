import Decimal from "decimal.js";
import {
  COST_BENEFIT_SCORE_LIMITS,
  COST_BENEFIT_WEIGHTS,
  COST_DAILY_REFERENCE_RD,
  DEFAULT_SHOPPING_ITEM_STATUS,
  IMPACT_SCORES,
} from "../shopping.constants";
import type {
  ImpactLevel,
  PriorityBlock,
  Product,
  ShoppingItem,
} from "../shopping.types";
import { multiplyMoney } from "../utils/money.utils";
import type { DemandCalculationItem } from "./demand.engine";

const SCORE_DECIMALS = 2;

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

const IMPACT_TO_DEFAULT_BLOCK: Readonly<Record<ImpactLevel, PriorityBlock>> = {
  CRITICO: "ALTA",
  OPERATIVO: "MEDIA",
  PRESCINDIBLE: "BAJA",
};

export const calculateDailyCost = (
  unitPrice: number,
  yieldDays: number,
): number => {
  if (unitPrice <= 0) {
    return 0;
  }
  return new Decimal(unitPrice)
    .dividedBy(yieldDays)
    .toDecimalPlaces(SCORE_DECIMALS, Decimal.ROUND_HALF_UP)
    .toNumber();
};

export const calculateCostBenefitScore = (
  product: Pick<Product, "unitPrice" | "yieldDays" | "impactLevel">,
  costDailyReference: number = COST_DAILY_REFERENCE_RD,
): number => {
  if (product.unitPrice === 0) {
    return COST_BENEFIT_SCORE_LIMITS.MAX;
  }

  const dailyCost = new Decimal(product.unitPrice).dividedBy(product.yieldDays);

  // Fórmula de saturación: 10 / (1 + (costoDiario / costoDiarioReferencia))
  const efficiencyScore = new Decimal(COST_BENEFIT_SCORE_LIMITS.MAX).dividedBy(
    new Decimal(1).plus(dailyCost.dividedBy(costDailyReference)),
  );

  const impactScore = new Decimal(IMPACT_SCORES[product.impactLevel]);

  const rawScore = efficiencyScore
    .times(COST_BENEFIT_WEIGHTS.EFFICIENCY)
    .plus(impactScore.times(COST_BENEFIT_WEIGHTS.IMPACT));

  const clampedScore = Decimal.min(
    COST_BENEFIT_SCORE_LIMITS.MAX,
    Decimal.max(COST_BENEFIT_SCORE_LIMITS.MIN, rawScore),
  );

  return clampedScore
    .toDecimalPlaces(SCORE_DECIMALS, Decimal.ROUND_HALF_UP)
    .toNumber();
};

export const resolvePriorityBlock = (
  product: Pick<Product, "id" | "impactLevel">,
  priorityOverrides?: Readonly<Record<string, PriorityBlock>>,
): PriorityBlock => {
  const override = priorityOverrides?.[product.id];
  if (override) {
    return override;
  }
  return IMPACT_TO_DEFAULT_BLOCK[product.impactLevel];
};

const compareScoredItems = (
  a: ScoredShoppingItem,
  b: ScoredShoppingItem,
): number => {
  // 1. Mayor puntuación de costo-beneficio primero
  if (b.costBenefitScore !== a.costBenefitScore) {
    return b.costBenefitScore - a.costBenefitScore;
  }

  // 2. Desempate 1: mayor rendimiento en días primero
  if (b.yieldDays !== a.yieldDays) {
    return b.yieldDays - a.yieldDays;
  }

  // 3. Desempate 2: menor costo total primero
  if (a.totalCost !== b.totalCost) {
    return a.totalCost - b.totalCost;
  }

  // 4. Desempate 3: orden alfabético por nombre y finalmente por ID
  const nameOrder = a.productName.localeCompare(b.productName);
  if (nameOrder !== 0) {
    return nameOrder;
  }

  return a.productId.localeCompare(b.productId);
};

export const scoreAndGroupItems = (
  demandItems: readonly DemandCalculationItem[],
  options: ScoringOptions = {},
): GroupedShoppingBlocks => {
  const {
    costDailyReference = COST_DAILY_REFERENCE_RD,
    priorityOverrides,
  } = options;

  const coveredByInventory: DemandCalculationItem[] = [];
  const alta: ScoredShoppingItem[] = [];
  const media: ScoredShoppingItem[] = [];
  const baja: ScoredShoppingItem[] = [];

  for (const item of demandItems) {
    if (item.isCoveredByInventory || item.netQuantity === 0) {
      coveredByInventory.push(item);
      continue;
    }

    const priority = resolvePriorityBlock(item.product, priorityOverrides);
    const dailyCost = calculateDailyCost(
      item.product.unitPrice,
      item.product.yieldDays,
    );
    const costBenefitScore = calculateCostBenefitScore(
      item.product,
      costDailyReference,
    );
    const totalCost = multiplyMoney(item.netQuantity, item.product.unitPrice);

    const scoredItem: ScoredShoppingItem = {
      productId: item.product.id,
      productName: item.product.name,
      functionalCategory: item.product.functionalCategory,
      netQuantity: item.netQuantity,
      unitPrice: item.product.unitPrice,
      priority,
      costBenefitScore,
      status: DEFAULT_SHOPPING_ITEM_STATUS,
      yieldDays: item.product.yieldDays,
      dailyCost,
      totalCost,
      coveragePercent: item.coveragePercent,
    };

    if (priority === "ALTA") {
      alta.push(scoredItem);
    } else if (priority === "MEDIA") {
      media.push(scoredItem);
    } else {
      baja.push(scoredItem);
    }
  }

  return {
    ALTA: [...alta].sort(compareScoredItems),
    MEDIA: [...media].sort(compareScoredItems),
    BAJA: [...baja].sort(compareScoredItems),
    coveredByInventory,
  };
};