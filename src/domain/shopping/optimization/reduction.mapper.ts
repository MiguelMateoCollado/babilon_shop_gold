import Decimal from "decimal.js";
import { isGreaterThanOrEqual } from "../../shared/money/money.comparisons";
import {
  addMoney,
  multiplyMoney,
  subtractMoney,
  sumMoney,
} from "../../shared/money/money.operations";
import { applyPriceBuffer } from "../../shared/money/money.percentages";
import type { ScoredShoppingItem } from "../scoring/scoring.types";
import type { ProportionalReductionResult } from "./optimization.types";

interface ReductionAccumulator {
  readonly reducedMedia: readonly ScoredShoppingItem[];
  readonly totalSavings: number;
}

export const reduceQuantitiesProportionally = (
  mediaItems: readonly ScoredShoppingItem[],
  targetSavings: number,
  priceBufferPercent: number = 0,
): ProportionalReductionResult => {
  const activeItems = mediaItems.filter((item) => item.status === "aprobado");

  if (targetSavings <= 0 || activeItems.length === 0) {
    return {
      reducedMedia: mediaItems.map((item) => ({ ...item })),
      totalSavings: 0,
      targetMet: targetSavings <= 0,
    };
  }

  const totalMediaProjected = sumMoney(
    activeItems.map((item) =>
      applyPriceBuffer(item.totalCost, priceBufferPercent),
    ),
  );

  if (totalMediaProjected <= 0) {
    return {
      reducedMedia: mediaItems.map((item) => ({ ...item })),
      totalSavings: 0,
      targetMet: false,
    };
  }

  const reductionRatio = Decimal.min(
    1,
    new Decimal(targetSavings).dividedBy(totalMediaProjected),
  );
  const keepFactor = new Decimal(1).minus(reductionRatio);

  const result = mediaItems.reduce<ReductionAccumulator>(
    (acc, item) => {
      if (item.status !== "aprobado") {
        return {
          ...acc,
          reducedMedia: [...acc.reducedMedia, { ...item }],
        };
      }

      const newQuantity = new Decimal(item.netQuantity)
        .times(keepFactor)
        .toDecimalPlaces(2, Decimal.ROUND_DOWN)
        .toNumber();

      const newTotalCost = multiplyMoney(newQuantity, item.unitPrice);
      const itemSavings = subtractMoney(
        applyPriceBuffer(item.totalCost, priceBufferPercent),
        applyPriceBuffer(newTotalCost, priceBufferPercent),
      );

      const updatedItem: ScoredShoppingItem = {
        ...item,
        netQuantity: newQuantity,
        totalCost: newTotalCost,
        status: newQuantity === 0 ? "podado" : item.status,
      };

      return {
        reducedMedia: [...acc.reducedMedia, updatedItem],
        totalSavings: addMoney(acc.totalSavings, itemSavings),
      };
    },
    { reducedMedia: [], totalSavings: 0 },
  );

  return {
    reducedMedia: result.reducedMedia,
    totalSavings: result.totalSavings,
    targetMet: isGreaterThanOrEqual(result.totalSavings, targetSavings),
  };
};