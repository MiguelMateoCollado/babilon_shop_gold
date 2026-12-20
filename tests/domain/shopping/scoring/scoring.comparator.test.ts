import { describe, expect, it } from "bun:test";
import { compareScoredItems } from "../../../../src/domain/shopping/scoring/scoring.comparator";
import type { ScoredShoppingItem } from "../../../../src/domain/shopping/scoring/scoring.types";

const makeItem = (
  overrides: Partial<ScoredShoppingItem> &
    Pick<ScoredShoppingItem, "productId" | "productName">,
): ScoredShoppingItem => ({
  functionalCategory: "general",
  netQuantity: 1,
  unitPrice: 100,
  priority: "MEDIA",
  costBenefitScore: 7,
  status: "aprobado",
  yieldDays: 10,
  dailyCost: 10,
  totalCost: 100,
  coveragePercent: 0,
  ...overrides,
});

describe("scoring.comparator — compareScoredItems", () => {
  it("ordena primero por mayor score, luego por mayor yieldDays y luego por menor totalCost", () => {
    const highScore = makeItem({
      productId: "01950a1b-7c3e-7000-8000-000000000001",
      productName: "A",
      costBenefitScore: 9,
      yieldDays: 5,
    });
    const tiedLongYield = makeItem({
      productId: "01950a1b-7c3e-7000-8000-000000000002",
      productName: "B",
      costBenefitScore: 7,
      yieldDays: 15,
      totalCost: 500,
    });
    const tiedShortYield = makeItem({
      productId: "01950a1b-7c3e-7000-8000-000000000003",
      productName: "C",
      costBenefitScore: 7,
      yieldDays: 5,
      totalCost: 100,
    });

    const sorted = [tiedShortYield, tiedLongYield, highScore].sort(
      compareScoredItems,
    );

    expect(sorted.map((item) => item.productName)).toEqual(["A", "B", "C"]);
  });
});