import type { ScoredShoppingItem } from "./scoring.types";

export const compareScoredItems = (
  a: ScoredShoppingItem,
  b: ScoredShoppingItem,
): number => {
  if (b.costBenefitScore !== a.costBenefitScore) {
    return b.costBenefitScore - a.costBenefitScore;
  }

  if (b.yieldDays !== a.yieldDays) {
    return b.yieldDays - a.yieldDays;
  }

  if (a.totalCost !== b.totalCost) {
    return a.totalCost - b.totalCost;
  }

  const nameOrder = a.productName.localeCompare(b.productName);
  if (nameOrder !== 0) {
    return nameOrder;
  }

  return a.productId.localeCompare(b.productId);
};