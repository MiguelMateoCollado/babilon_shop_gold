import { describe, expect, it } from "bun:test";
import { pruneByLowestScore } from "../../../../src/domain/shopping/optimization/prune.mapper";
import type { OptimizableBlocks } from "../../../../src/domain/shopping/optimization/optimization.types";
import type { ScoredShoppingItem } from "../../../../src/domain/shopping/scoring/scoring.types";

const makeItem = (
  overrides: Partial<ScoredShoppingItem> &
    Pick<
      ScoredShoppingItem,
      "productId" | "productName" | "priority" | "totalCost" | "costBenefitScore"
    >,
): ScoredShoppingItem => ({
  functionalCategory: "general",
  netQuantity: 1,
  unitPrice: overrides.totalCost,
  status: "aprobado",
  yieldDays: 15,
  dailyCost: overrides.totalCost / 15,
  coveragePercent: 0,
  ...overrides,
});

const buildBlocks = (): OptimizableBlocks => ({
  ALTA: [
    makeItem({
      productId: "01950a1b-7c3e-7000-8000-000000000001",
      productName: "Canasta Vital",
      priority: "ALTA",
      totalCost: 4500,
      costBenefitScore: 9.2,
    }),
  ],
  MEDIA: [
    makeItem({
      productId: "01950a1b-7c3e-7000-8000-000000000002",
      productName: "Detergente",
      priority: "MEDIA",
      totalCost: 3250,
      costBenefitScore: 8.2,
    }),
    makeItem({
      productId: "01950a1b-7c3e-7000-8000-000000000003",
      productName: "Salsa gourmet",
      priority: "MEDIA",
      totalCost: 650,
      costBenefitScore: 4.5,
    }),
  ],
  BAJA: [
    makeItem({
      productId: "01950a1b-7c3e-7000-8000-000000000004",
      productName: "Refrescos",
      priority: "BAJA",
      totalCost: 1000,
      costBenefitScore: 2.5,
    }),
  ],
});

describe("prune.mapper — pruneByLowestScore", () => {
  it("poda primero BAJA y luego el peor score de MEDIA hasta cubrir RD$ 1,400", () => {
    const result = pruneByLowestScore(buildBlocks(), 1400, 0);

    expect(result.targetMet).toBe(true);
    expect(result.totalSavings).toBe(1650);
    expect(result.prunedItems.map((i) => i.productName)).toEqual([
      "Refrescos",
      "Salsa gourmet",
    ]);
    expect(result.blocks.MEDIA[0]?.status).toBe("aprobado");
    expect(result.blocks.MEDIA[1]?.status).toBe("podado");
    expect(result.blocks.BAJA[0]?.status).toBe("podado");
  });

  it("CA-05: nunca poda el bloque ALTA aunque el objetivo supere MEDIA + BAJA", () => {
    const result = pruneByLowestScore(buildBlocks(), 8000, 0);

    expect(result.targetMet).toBe(false);
    expect(result.totalSavings).toBe(4900);
    expect(result.blocks.ALTA[0]?.status).toBe("aprobado");
  });
});