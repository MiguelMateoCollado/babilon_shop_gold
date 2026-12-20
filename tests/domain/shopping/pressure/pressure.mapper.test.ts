import { describe, expect, it } from "bun:test";
import { mapBlocksToPressureDiagnostic } from "../../../../src/domain/shopping/pressure/pressure.mapper";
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

describe("pressure.mapper — mapBlocksToPressureDiagnostic", () => {
  it("calcula pesos, densidad C/B y detecta anclas Pareto estrictamente > 50%", () => {
    const blocks: Pick<GroupedShoppingBlocks, "ALTA" | "MEDIA" | "BAJA"> = {
      ALTA: [
        makeItem({
          productId: "01950a1b-7c3e-7000-8000-000000000001",
          productName: "Canasta Vital Base",
          priority: "ALTA",
          totalCost: 3000, // 66.67% -> Ancla
          costBenefitScore: 9.5,
        }),
        makeItem({
          productId: "01950a1b-7c3e-7000-8000-000000000002",
          productName: "Proteínas y Aceite",
          priority: "ALTA",
          totalCost: 1500, // 33.33%
          costBenefitScore: 8.5,
        }),
      ],
      MEDIA: [
        makeItem({
          productId: "01950a1b-7c3e-7000-8000-000000000003",
          productName: "Detergente",
          priority: "MEDIA",
          totalCost: 1950, // exactamente 50% -> NO es ancla
          costBenefitScore: 8.0,
        }),
        makeItem({
          productId: "01950a1b-7c3e-7000-8000-000000000004",
          productName: "Vegetales",
          priority: "MEDIA",
          totalCost: 1950, // exactamente 50% -> NO es ancla
          costBenefitScore: 7.0,
        }),
      ],
      BAJA: [
        makeItem({
          productId: "01950a1b-7c3e-7000-8000-000000000005",
          productName: "Refrescos",
          priority: "BAJA",
          totalCost: 1000, // 100% -> Ancla
          costBenefitScore: 2.5,
        }),
      ],
    };

    const result = mapBlocksToPressureDiagnostic(8000, blocks, 0);

    expect(result.blocks.ALTA.weightOfBudgetPercent).toBe(56.25);
    expect(result.blocks.MEDIA.weightOfBudgetPercent).toBe(48.75);
    expect(result.blocks.BAJA.weightOfBudgetPercent).toBe(12.5);
    expect(result.hasVitalCompressionAlert).toBe(false);

    expect(result.blocks.ALTA.averageCostBenefitDensity).toBe(9);
    expect(result.blocks.MEDIA.averageCostBenefitDensity).toBe(7.5);
    expect(result.blocks.BAJA.averageCostBenefitDensity).toBe(2.5);

    expect(result.blocks.ALTA.paretoAnchors).toHaveLength(1);
    expect(result.blocks.MEDIA.paretoAnchors).toHaveLength(0);
    expect(result.blocks.BAJA.paretoAnchors).toHaveLength(1);
    expect(result.allParetoAnchors).toHaveLength(2);
  });

  it("dispara alerta de compresión vital cuando ALTA supera el 65% (incluyendo buffer)", () => {
    const blocks: Pick<GroupedShoppingBlocks, "ALTA" | "MEDIA" | "BAJA"> = {
      ALTA: [
        makeItem({
          productId: "01950a1b-7c3e-7000-8000-000000000001",
          productName: "Canasta Vital",
          priority: "ALTA",
          totalCost: 5100, // Sin buffer: 63.75%. Con 3%: 5253 -> 65.66%
          costBenefitScore: 9.0,
        }),
      ],
      MEDIA: [],
      BAJA: [],
    };

    const withoutBuffer = mapBlocksToPressureDiagnostic(8000, blocks, 0);
    const withBuffer = mapBlocksToPressureDiagnostic(8000, blocks, 3);

    expect(withoutBuffer.hasVitalCompressionAlert).toBe(false);
    expect(withBuffer.vitalPressurePercent).toBe(65.66);
    expect(withBuffer.hasVitalCompressionAlert).toBe(true);
    expect(withBuffer.blocks.MEDIA.averageCostBenefitDensity).toBe(0);
  });
});