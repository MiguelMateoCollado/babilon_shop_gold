import { describe, expect, it } from "bun:test";
import { mapBlocksToCostProjection } from "../../../../src/domain/shopping/cascade/cascade-costs.mapper";
import type {
  GroupedShoppingBlocks,
  ScoredShoppingItem,
} from "../../../../src/domain/shopping/scoring/scoring.types";

const makeItem = (
  overrides: Partial<ScoredShoppingItem> &
    Pick<ScoredShoppingItem, "productId" | "productName" | "priority" | "totalCost">,
): ScoredShoppingItem => ({
  functionalCategory: "general",
  netQuantity: 1,
  unitPrice: overrides.totalCost,
  costBenefitScore: 8,
  status: "aprobado",
  yieldDays: 15,
  dailyCost: overrides.totalCost / 15,
  coveragePercent: 0,
  ...overrides,
});

describe("cascade-costs.mapper — mapBlocksToCostProjection", () => {
  it("calcula costos base y proyectados por bloque con buffer 0% y 3%", () => {
    const blocks: Pick<GroupedShoppingBlocks, "ALTA" | "MEDIA" | "BAJA"> = {
      ALTA: [
        makeItem({
          productId: "01950a1b-7c3e-7000-8000-000000000001",
          productName: "Canasta Vital",
          priority: "ALTA",
          totalCost: 4500,
        }),
      ],
      MEDIA: [
        makeItem({
          productId: "01950a1b-7c3e-7000-8000-000000000002",
          productName: "Limpieza",
          priority: "MEDIA",
          totalCost: 3900,
        }),
      ],
      BAJA: [
        makeItem({
          productId: "01950a1b-7c3e-7000-8000-000000000003",
          productName: "Snacks",
          priority: "BAJA",
          totalCost: 1000,
        }),
      ],
    };

    const noBuffer = mapBlocksToCostProjection(blocks, 0);
    expect(noBuffer.totalBaseCost).toBe(9400);
    expect(noBuffer.totalProjectedCost).toBe(9400);

    const withBuffer = mapBlocksToCostProjection(blocks, 3);
    expect(withBuffer.ALTA.projectedCost).toBe(4635);
    expect(withBuffer.MEDIA.projectedCost).toBe(4017);
    expect(withBuffer.BAJA.projectedCost).toBe(1030);
    expect(withBuffer.totalProjectedCost).toBe(9682);
  });
});