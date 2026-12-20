import { describe, expect, it } from "bun:test";
import { reduceQuantitiesProportionally } from "../../../../src/domain/shopping/optimization/reduction.mapper";
import type { ScoredShoppingItem } from "../../../../src/domain/shopping/scoring/scoring.types";

describe("reduction.mapper — reduceQuantitiesProportionally", () => {
  it("reduce cantidades de MEDIA proporcionalmente manteniendo variedad", () => {
    const media: readonly ScoredShoppingItem[] = [
      {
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
      },
      {
        productId: "01950a1b-7c3e-7000-8000-000000000003",
        productName: "Salsa",
        functionalCategory: "condimentos",
        priority: "MEDIA",
        netQuantity: 1,
        unitPrice: 650,
        totalCost: 650,
        costBenefitScore: 4.5,
        status: "aprobado",
        yieldDays: 20,
        dailyCost: 32.5,
        coveragePercent: 0,
      },
    ];

    const result = reduceQuantitiesProportionally(media, 390, 0);

    expect(result.targetMet).toBe(true);
    expect(result.totalSavings).toBe(390);
    expect(result.reducedMedia[0]?.netQuantity).toBe(1.8);
    expect(result.reducedMedia[1]?.netQuantity).toBe(0.9);
  });
});