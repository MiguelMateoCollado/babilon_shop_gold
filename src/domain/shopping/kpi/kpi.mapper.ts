import Decimal from "decimal.js";
import { isLessThan } from "../../shared/money/money.comparisons";
import { subtractMoney, sumMoney } from "../../shared/money/money.operations";
import {
  applyPriceBuffer,
  calculatePercentageOf,
} from "../../shared/money/money.percentages";
import type { ScoredShoppingItem } from "../scoring/scoring.types";
import type { KpiCalculationInput, ShoppingCycleKpis } from "./kpi.types";
import {
  calculateAccumulatedImpact,
  distributeSurplus,
} from "./surplus.mapper";

const KPI_PERCENT_DECIMALS = 1;
const QUALITY_SCORE_DECIMALS = 2;

const getApprovedItems = (
  items: readonly ScoredShoppingItem[],
): readonly ScoredShoppingItem[] =>
  items.filter((item) => item.status === "aprobado");

const calculateProjectedApprovedCost = (
  items: readonly ScoredShoppingItem[],
  priceBufferPercent: number,
): number =>
  applyPriceBuffer(
    sumMoney(items.map((item) => item.totalCost)),
    priceBufferPercent,
  );

export const calculateCartQualityScore = (
  approvedItems: readonly ScoredShoppingItem[],
): number => {
  const totalCost = sumMoney(approvedItems.map((item) => item.totalCost));
  if (totalCost <= 0) {
    return 0;
  }

  const weightedSum = approvedItems.reduce(
    (acc, item) =>
      acc.plus(new Decimal(item.totalCost).times(item.costBenefitScore)),
    new Decimal(0),
  );

  return weightedSum
    .dividedBy(totalCost)
    .toDecimalPlaces(QUALITY_SCORE_DECIMALS, Decimal.ROUND_HALF_UP)
    .toNumber();
};

export const mapCycleToKpis = (
  input: KpiCalculationInput,
): ShoppingCycleKpis => {
  const {
    budgetCap,
    blocks,
    priceBufferPercent,
    savingsPercent,
    debtPercent,
    history = [],
  } = input;

  const approvedAlta = getApprovedItems(blocks.ALTA);
  const approvedMedia = getApprovedItems(blocks.MEDIA);
  const approvedBaja = getApprovedItems(blocks.BAJA);
  const allApproved = [...approvedAlta, ...approvedMedia, ...approvedBaja];

  const altaProjectedCost = calculateProjectedApprovedCost(
    approvedAlta,
    priceBufferPercent,
  );
  const mediaProjectedCost = calculateProjectedApprovedCost(
    approvedMedia,
    priceBufferPercent,
  );
  const bajaProjectedCost = calculateProjectedApprovedCost(
    approvedBaja,
    priceBufferPercent,
  );

  const totalFinalCost = sumMoney([
    altaProjectedCost,
    mediaProjectedCost,
    bajaProjectedCost,
  ]);

  const surplus = isLessThan(totalFinalCost, budgetCap)
    ? subtractMoney(budgetCap, totalFinalCost)
    : 0;

  const vitalCoveragePercent =
    altaProjectedCost === 0
      ? 100
      : Math.min(
          100,
          calculatePercentageOf(
            budgetCap,
            altaProjectedCost,
            KPI_PERCENT_DECIMALS,
          ),
        );

  const surplusDistribution = distributeSurplus(
    surplus,
    savingsPercent,
    debtPercent,
  );

  return {
    surplusRatePercent: calculatePercentageOf(
      surplus,
      budgetCap,
      KPI_PERCENT_DECIMALS,
    ),
    vitalCoveragePercent,
    isDeficientPurchase: isLessThan(vitalCoveragePercent, 100),
    cartQualityScore: calculateCartQualityScore(allApproved),
    vitalPressurePercent: calculatePercentageOf(
      altaProjectedCost,
      budgetCap,
      KPI_PERCENT_DECIMALS,
    ),
    surplusDistribution,
    accumulatedImpact: calculateAccumulatedImpact(history, surplusDistribution),
  };
};