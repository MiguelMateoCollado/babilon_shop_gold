import { describe, expect, it } from "bun:test";
import { mapBlocksToCascade } from "../../../../src/domain/shopping/cascade/cascade.mapper";
import type {
  GroupedShoppingBlocks,
  ScoredShoppingItem,
} from "../../../../src/domain/shopping/scoring/scoring.types";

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

const buildMasterBlocks = (): Pick<
  GroupedShoppingBlocks,
  "ALTA" | "MEDIA" | "BAJA"
> => ({
  ALTA: [
    makeItem({
      productId: "01950a1b-7c3e-7000-8000-000000000001",
      productName: "Canasta Vital Base",
      priority: "ALTA",
      totalCost: 3000,
      costBenefitScore: 9.5,
    }),
    makeItem({
      productId: "01950a1b-7c3e-7000-8000-000000000002",
      productName: "Proteínas y Aceite",
      priority: "ALTA",
      totalCost: 1500,
      costBenefitScore: 8.8,
    }),
  ],
  MEDIA: [
    makeItem({
      productId: "01950a1b-7c3e-7000-8000-000000000003",
      productName: "Detergente y Limpieza",
      priority: "MEDIA",
      totalCost: 3250,
      costBenefitScore: 8.2,
    }),
    makeItem({
      productId: "01950a1b-7c3e-7000-8000-000000000004",
      productName: "Salsa gourmet",
      priority: "MEDIA",
      totalCost: 650,
      costBenefitScore: 4.5,
    }),
  ],
  BAJA: [
    makeItem({
      productId: "01950a1b-7c3e-7000-8000-000000000005",
      productName: "Refrescos y snacks",
      priority: "BAJA",
      totalCost: 1000,
      costBenefitScore: 2.5,
    }),
  ],
});

describe("cascade.mapper — mapBlocksToCascade", () => {
  it("CA-04: reporta DEFICIT_CRITICO cuando el presupuesto no cubre ALTA y asigna RD$ 0 a MEDIA y BAJA", () => {
    const result = mapBlocksToCascade(4000, buildMasterBlocks(), 0);

    expect(result.status).toBe("DEFICIT_CRITICO");
    expect(result.allocations.ALTA.deficit).toBe(500);
    expect(result.allocations.MEDIA.allocatedBudget).toBe(0);
    expect(result.allocations.BAJA.allocatedBudget).toBe(0);
    expect(result.cutoffBlock).toBe("ALTA");
    expect(result.cutoffItem?.productName).toBe("Proteínas y Aceite");
  });

  it("reporta DEFICIT_OPERATIVO en MEDIA con punto de corte exacto en el escenario maestro", () => {
    const result = mapBlocksToCascade(8000, buildMasterBlocks(), 0);

    expect(result.status).toBe("DEFICIT_OPERATIVO");
    expect(result.allocations.ALTA.fullyCovered).toBe(true);
    expect(result.allocations.MEDIA.deficit).toBe(400);
    expect(result.allocations.MEDIA.coveredItems).toHaveLength(1);
    expect(result.allocations.MEDIA.uncoveredItems).toHaveLength(1);
    expect(result.cutoffBlock).toBe("MEDIA");
    expect(result.cutoffItem?.productName).toBe("Salsa gourmet");
    expect(result.totalDeficit).toBe(1400);
  });

  it("reporta SOBRANTE exacto cuando el presupuesto cubre todos los bloques", () => {
    const result = mapBlocksToCascade(10000, buildMasterBlocks(), 0);

    expect(result.status).toBe("SOBRANTE");
    expect(result.totalAllocated).toBe(9400);
    expect(result.surplus).toBe(600);
    expect(result.cutoffBlock).toBeNull();
    expect(result.cutoffItem).toBeNull();
  });
});