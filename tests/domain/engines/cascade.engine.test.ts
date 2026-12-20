import { describe, expect, it } from "bun:test";
import {
  calculateBlockCosts,
  runBudgetCascade,
} from "../../../src/domain/engines/cascade.engine";
import type {
  GroupedShoppingBlocks,
  ScoredShoppingItem,
} from "../../../src/domain/engines/scoring.engine";

const makeScoredItem = (
  overrides: Partial<ScoredShoppingItem> &
    Pick<ScoredShoppingItem, "productId" | "productName" | "priority" | "totalCost" | "costBenefitScore">,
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
    makeScoredItem({
      productId: "01950a1b-7c3e-7000-8000-000000000001",
      productName: "Canasta Vital Base",
      priority: "ALTA",
      totalCost: 3000,
      costBenefitScore: 9.5,
    }),
    makeScoredItem({
      productId: "01950a1b-7c3e-7000-8000-000000000002",
      productName: "Proteínas y Aceite",
      priority: "ALTA",
      totalCost: 1500,
      costBenefitScore: 8.8,
    }),
  ],
  MEDIA: [
    makeScoredItem({
      productId: "01950a1b-7c3e-7000-8000-000000000003",
      productName: "Detergente y Limpieza",
      priority: "MEDIA",
      totalCost: 3250,
      costBenefitScore: 8.2,
    }),
    makeScoredItem({
      productId: "01950a1b-7c3e-7000-8000-000000000004",
      productName: "Salsa gourmet",
      priority: "MEDIA",
      totalCost: 650,
      costBenefitScore: 4.5,
    }),
  ],
  BAJA: [
    makeScoredItem({
      productId: "01950a1b-7c3e-7000-8000-000000000005",
      productName: "Refrescos y snacks",
      priority: "BAJA",
      totalCost: 1000,
      costBenefitScore: 2.5,
    }),
  ],
});

describe("cascade.engine — calculateBlockCosts", () => {
  it("calcula costos base y proyectados aplicando el margen de variación (0% y 3%)", () => {
    const blocks = buildMasterBlocks();

    const noBuffer = calculateBlockCosts(blocks, 0);
    expect(noBuffer.ALTA.projectedCost).toBe(4500);
    expect(noBuffer.MEDIA.projectedCost).toBe(3900);
    expect(noBuffer.BAJA.projectedCost).toBe(1000);
    expect(noBuffer.totalProjectedCost).toBe(9400);

    const withBuffer = calculateBlockCosts(blocks, 3);
    expect(withBuffer.ALTA.projectedCost).toBe(4635);
    expect(withBuffer.MEDIA.projectedCost).toBe(4017);
    expect(withBuffer.BAJA.projectedCost).toBe(1030);
    expect(withBuffer.totalProjectedCost).toBe(9682);
  });
});

describe("cascade.engine — runBudgetCascade", () => {
  it("CA-04: reporta DEFICIT_CRITICO cuando el presupuesto no cubre el bloque ALTA y asigna RD$ 0 a MEDIA y BAJA", () => {
    const blocks = buildMasterBlocks();
    const result = runBudgetCascade(4000, blocks, 0);

    expect(result.status).toBe("DEFICIT_CRITICO");
    expect(result.allocations.ALTA.fullyCovered).toBe(false);
    expect(result.allocations.ALTA.allocatedBudget).toBe(4000);
    expect(result.allocations.ALTA.deficit).toBe(500);
    expect(result.allocations.MEDIA.allocatedBudget).toBe(0);
    expect(result.allocations.BAJA.allocatedBudget).toBe(0);
    expect(result.cutoffBlock).toBe("ALTA");
    expect(result.cutoffItem?.productName).toBe("Proteínas y Aceite");
    expect(result.surplus).toBe(0);
  });

  it("reporta DEFICIT_OPERATIVO en MEDIA con punto de corte exacto en el escenario maestro (RD$ 8,000 vs RD$ 9,400)", () => {
    const blocks = buildMasterBlocks();
    const result = runBudgetCascade(8000, blocks, 0);

    expect(result.status).toBe("DEFICIT_OPERATIVO");
    expect(result.allocations.ALTA.fullyCovered).toBe(true);
    expect(result.allocations.ALTA.remainingAfterBlock).toBe(3500);

    expect(result.allocations.MEDIA.fullyCovered).toBe(false);
    expect(result.allocations.MEDIA.allocatedBudget).toBe(3500);
    expect(result.allocations.MEDIA.deficit).toBe(400);
    expect(result.allocations.MEDIA.coveredItems).toHaveLength(1);
    expect(result.allocations.MEDIA.uncoveredItems).toHaveLength(1);

    expect(result.allocations.BAJA.allocatedBudget).toBe(0);
    expect(result.allocations.BAJA.deficit).toBe(1000);

    expect(result.cutoffBlock).toBe("MEDIA");
    expect(result.cutoffItem?.productName).toBe("Salsa gourmet");
    expect(result.totalDeficit).toBe(1400);
    expect(result.surplus).toBe(0);
  });

  it("reporta SOBRANTE exacto cuando el presupuesto cubre los 3 bloques", () => {
    const blocks = buildMasterBlocks();
    const result = runBudgetCascade(10000, blocks, 0);

    expect(result.status).toBe("SOBRANTE");
    expect(result.allocations.ALTA.fullyCovered).toBe(true);
    expect(result.allocations.MEDIA.fullyCovered).toBe(true);
    expect(result.allocations.BAJA.fullyCovered).toBe(true);
    expect(result.totalAllocated).toBe(9400);
    expect(result.totalDeficit).toBe(0);
    expect(result.surplus).toBe(600);
    expect(result.cutoffBlock).toBeNull();
    expect(result.cutoffItem).toBeNull();
  });

  it("no muta los bloques de entrada (inmutabilidad)", () => {
    const blocks = buildMasterBlocks();
    const frozenBlocks = Object.freeze({
      ALTA: Object.freeze([...blocks.ALTA]),
      MEDIA: Object.freeze([...blocks.MEDIA]),
      BAJA: Object.freeze([...blocks.BAJA]),
    });

    const result = runBudgetCascade(8000, frozenBlocks, 3);
    expect(result.status).toBe("DEFICIT_OPERATIVO");
    expect(frozenBlocks.ALTA).toHaveLength(2);
    expect(frozenBlocks.MEDIA).toHaveLength(2);
    expect(frozenBlocks.BAJA).toHaveLength(1);
  });
});