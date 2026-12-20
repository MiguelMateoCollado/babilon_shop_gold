import { describe, expect, it } from "bun:test";
import { suggestTemporalDecoupling } from "../../../../src/domain/shopping/optimization/decoupling.mapper";
import type { OptimizableBlocks } from "../../../../src/domain/shopping/optimization/optimization.types";

describe("decoupling.mapper — suggestTemporalDecoupling", () => {
  it("sugiere posponer ítems con cobertura en inventario >= 60%", () => {
    const blocks: OptimizableBlocks = {
      ALTA: [],
      MEDIA: [
        {
          productId: "01950a1b-7c3e-7000-8000-000000000002",
          productName: "Detergente",
          functionalCategory: "limpieza",
          priority: "MEDIA",
          netQuantity: 1,
          unitPrice: 1100,
          totalCost: 1100,
          costBenefitScore: 8.2,
          status: "aprobado",
          yieldDays: 30,
          dailyCost: 36.67,
          coveragePercent: 65,
        },
      ],
      BAJA: [],
    };

    const suggestions = suggestTemporalDecoupling(blocks, 0);

    expect(suggestions).toHaveLength(1);
    expect(suggestions[0]?.coveragePercent).toBe(65);
    expect(suggestions[0]?.potentialSavings).toBe(1100);
  });
});