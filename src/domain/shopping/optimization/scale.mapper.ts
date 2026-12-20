import { isGreaterThan } from "../../shared/money/money.comparisons";
import {
  multiplyMoney,
  subtractMoney,
} from "../../shared/money/money.operations";
import type { ScoredShoppingItem } from "../scoring/scoring.types";
import type {
  ScaleOffer,
  ScaleOpportunityEvaluation,
} from "./optimization.types";

export const evaluateScaleOpportunity = (
  item: ScoredShoppingItem,
  offer: ScaleOffer,
  availableSurplus: number,
): ScaleOpportunityEvaluation => {
  const unitSavings = subtractMoney(item.unitPrice, offer.bulkUnitPrice);

  if (!isGreaterThan(unitSavings, 0)) {
    return {
      productId: item.productId,
      approved: false,
      reason: "La presentación por volumen no reduce el precio unitario",
      additionalCost: 0,
      unitSavings: 0,
    };
  }

  const bulkTotalCost = multiplyMoney(offer.bulkQuantity, offer.bulkUnitPrice);
  const additionalCost = Math.max(
    0,
    subtractMoney(bulkTotalCost, item.totalCost),
  );

  if (isGreaterThan(additionalCost, availableSurplus)) {
    return {
      productId: item.productId,
      approved: false,
      reason:
        "No existe excedente suficiente para financiar la compra por escala",
      additionalCost,
      unitSavings,
    };
  }

  if (
    offer.daysUntilExpiration !== undefined &&
    offer.daysUntilExpiration < offer.bulkYieldDays
  ) {
    return {
      productId: item.productId,
      approved: false,
      reason:
        "El formato por volumen vencería antes de consumirse según su rendimiento",
      additionalCost,
      unitSavings,
    };
  }

  return {
    productId: item.productId,
    approved: true,
    reason:
      "Compra por escala aprobada: reduce costo unitario sin riesgo de vencimiento",
    additionalCost,
    unitSavings,
  };
};