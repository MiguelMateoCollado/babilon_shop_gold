import Decimal from "decimal.js";
import { multiplyMoney } from "../../shared/money/money.operations";
import type { DemandCalculationItem } from "../demand/demand.types";
import { COST_BENEFIT_SCORE_LIMITS } from "../schemas/shopping-item.schema";
import { DEFAULT_SHOPPING_ITEM_STATUS } from "../shopping.constants";
import type { PriorityBlock, Product } from "../shopping.types";
import { compareScoredItems } from "./scoring.comparator";
import {
  COST_BENEFIT_WEIGHTS,
  COST_DAILY_REFERENCE_RD,
  IMPACT_SCORES,
  IMPACT_TO_DEFAULT_BLOCK,
} from "./scoring.constants";
import type {
  GroupedShoppingBlocks,
  ScoredShoppingItem,
  ScoringOptions,
} from "./scoring.types";

const SCORE_DECIMALS = 2;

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
  const efficiencyScore = new Decimal(COST_BENEFIT_SCORE_LIMITS.MAX).dividedBy(
    new Decimal(1).plus(dailyCost.dividedBy(costDailyReference)),
  );
  const impactScore = new Decimal(IMPACT_SCORES[product.impactLevel]);

  const rawScore = efficiencyScore
    .times(COST_BENEFIT_WEIGHTS.EFFICIENCY)
    .plus(impactScore.times(COST_BENEFIT_WEIGHTS.IMPACT));

  return Decimal.min(
    COST_BENEFIT_SCORE_LIMITS.MAX,
    Decimal.max(COST_BENEFIT_SCORE_LIMITS.MIN, rawScore),
  )
    .toDecimalPlaces(SCORE_DECIMALS, Decimal.ROUND_HALF_UP)
    .toNumber();
};

export const resolvePriorityBlock = (
  product: Pick<Product, "id" | "impactLevel">,
  priorityOverrides?: Readonly<Record<string, PriorityBlock>>,
): PriorityBlock =>
  priorityOverrides?.[product.id] ?? IMPACT_TO_DEFAULT_BLOCK[product.impactLevel];

export const mapDemandToScoredItem = (
  item: DemandCalculationItem,
  options: ScoringOptions = {},
): ScoredShoppingItem => {
  const {
    costDailyReference = COST_DAILY_REFERENCE_RD,
    priorityOverrides,
  } = options;

  return {
    productId: item.product.id,
    productName: item.product.name,
    functionalCategory: item.product.functionalCategory,
    netQuantity: item.netQuantity,
    unitPrice: item.product.unitPrice,
    priority: resolvePriorityBlock(item.product, priorityOverrides),
    costBenefitScore: calculateCostBenefitScore(
      item.product,
      costDailyReference,
    ),
    status: DEFAULT_SHOPPING_ITEM_STATUS,
    yieldDays: item.product.yieldDays,
    dailyCost: calculateDailyCost(item.product.unitPrice, item.product.yieldDays),
    totalCost: multiplyMoney(item.netQuantity, item.product.unitPrice),
    coveragePercent: item.coveragePercent,
  };
};

const sortBlock = (
  items: readonly ScoredShoppingItem[],
): readonly ScoredShoppingItem[] => [...items].sort(compareScoredItems);

export const scoreAndGroupItems = (
  demandItems: readonly DemandCalculationItem[],
  options: ScoringOptions = {},
): GroupedShoppingBlocks => {
  const coveredByInventory = demandItems.filter(
    (item) => item.isCoveredByInventory || item.netQuantity === 0,
  );

  const scoredItems = demandItems
    .filter((item) => !item.isCoveredByInventory && item.netQuantity > 0)
    .map((item) => mapDemandToScoredItem(item, options));

  const grouped = scoredItems.reduce<
    Record<PriorityBlock, readonly ScoredShoppingItem[]>
  >(
    (acc, item) => ({
      ...acc,
      [item.priority]: [...acc[item.priority], item],
    }),
    { ALTA: [], MEDIA: [], BAJA: [] },
  );

  return {
    ALTA: sortBlock(grouped.ALTA),
    MEDIA: sortBlock(grouped.MEDIA),
    BAJA: sortBlock(grouped.BAJA),
    coveredByInventory,
  };
};