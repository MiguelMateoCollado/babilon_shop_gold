import { describe, expect, it } from "bun:test";
import { evaluateScaleOpportunity } from "../../../../src/domain/shopping/optimization/scale.mapper";
import type { ScoredShoppingItem } from "../../../../src/domain/shopping/scoring/scoring.types";

const item: ScoredShoppingItem = {
  productId: "01950a1b-7c3e-7000-8000-000000000002",
  productName: "Detergente",
  functionalCategory: "limpieza",
  priority: "MEDIA",
  netQuantity: 2,
  unitPrice: 1625,
  totalCost: 3250,
  costBenefitScore: 8.2,
  status: "aprobado",
  yieldDays: 30,
  dailyCost: 54.17,
  coveragePercent: 0,
};

describe("scale.mapper — evaluateScaleOpportunity", () => {
  it("aprueba compra por escala cuando hay excedente y no vence antes de consumirse", () => {
    const result = evaluateScaleOpportunity(
      item,
      {
        productId: item.productId,
        bulkUnitPrice: 1400,
        bulkQuantity: 3,
        bulkYieldDays: 45,
        daysUntilExpiration: 90,
      },
      1000,
    );

    expect(result.approved).toBe(true);
    expect(result.additionalCost).toBe(950);
    expect(result.unitSavings).toBe(225);
  });

  it("rechaza si falta excedente o si vence antes del consumo", () => {
    expect(
      evaluateScaleOpportunity(
        item,
        {
          productId: item.productId,
          bulkUnitPrice: 1400,
          bulkQuantity: 3,
          bulkYieldDays: 45,
          daysUntilExpiration: 90,
        },
        500,
      ).approved,
    ).toBe(false);

    expect(
      evaluateScaleOpportunity(
        item,
        {
          productId: item.productId,
          bulkUnitPrice: 1400,
          bulkQuantity: 3,
          bulkYieldDays: 45,
          daysUntilExpiration: 30,
        },
        1500,
      ).approved,
    ).toBe(false);
  });
});