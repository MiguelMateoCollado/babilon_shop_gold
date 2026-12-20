import { describe, expect, it } from "bun:test";
import { suggestFunctionalSubstitutions } from "../../../../src/domain/shopping/optimization/substitution.mapper";
import type { ScoredShoppingItem } from "../../../../src/domain/shopping/scoring/scoring.types";
import type { Product } from "../../../../src/domain/shopping/shopping.types";

describe("substitution.mapper — suggestFunctionalSubstitutions", () => {
  it("sugiere el equivalente funcional más económico de la misma categoría", () => {
    const items: readonly ScoredShoppingItem[] = [
      {
        productId: "01950a1b-7c3e-7000-8000-000000000001",
        productName: "Aceite Comercial",
        functionalCategory: "aceites",
        priority: "ALTA",
        netQuantity: 1,
        unitPrice: 1500,
        totalCost: 1500,
        costBenefitScore: 8.5,
        status: "aprobado",
        yieldDays: 15,
        dailyCost: 100,
        coveragePercent: 0,
      },
    ];

    const catalog: readonly Product[] = [
      {
        id: "01950a1b-7c3e-7000-8000-000000000002",
        name: "Aceite Marca Propia",
        functionalCategory: "aceites",
        unitOfMeasure: "unidad",
        unitPrice: 1350,
        yieldDays: 15,
        impactLevel: "CRITICO",
      },
    ];

    const suggestions = suggestFunctionalSubstitutions(items, catalog);

    expect(suggestions).toHaveLength(1);
    expect(suggestions[0]?.totalSavings).toBe(150);
  });
});