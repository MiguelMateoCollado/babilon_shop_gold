import { describe, expect, it } from "bun:test";
import { diagnoseBudgetPressure } from "../../../src/domain/engines/pressure.engine";
import type {
  GroupedShoppingBlocks,
  ScoredShoppingItem,
} from "../../../src/domain/engines/scoring.engine";

const makeScoredItem = (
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

describe("pressure.engine — diagnoseBudgetPressure", () => {
  it("calcula pesos porcentuales, densidad C/B y detecta productos ancla Pareto (> 50%)", () => {
    const blocks: Pick<GroupedShoppingBlocks, "ALTA" | "MEDIA" | "BAJA"> = {
      ALTA: [
        makeScoredItem({
          productId: "01950a1b-7c3e-7000-8000-000000000001",
          productName: "Canasta Vital Base",
          priority: "ALTA",
          totalCost: 3000, // 66.67% de ALTA -> Ancla Pareto
          costBenefitScore: 9.5,
        }),
        makeScoredItem({
          productId: "01950a1b-7c3e-7000-8000-000000000002",
          productName: "Proteínas y Aceite",
          priority: "ALTA",
          totalCost: 1500, // 33.33% de ALTA
          costBenefitScore: 8.5,
        }),
      ],
      MEDIA: [
        makeScoredItem({
          productId: "01950a1b-7c3e-7000-8000-000000000003",
          productName: "Detergente",
          priority: "MEDIA",
          totalCost: 1950, // exactamente 50% -> NO supera 50%
          costBenefitScore: 8.0,
        }),
        makeScoredItem({
          productId: "01950a1b-7c3e-7000-8000-000000000004",
          productName: "Vegetales",
          priority: "MEDIA",
          totalCost: 1950, // exactamente 50% -> NO supera 50%
          costBenefitScore: 7.0,
        }),
      ],
      BAJA: [
        makeScoredItem({
          productId: "01950a1b-7c3e-7000-8000-000000000005",
          productName: "Refrescos",
          priority: "BAJA",
          totalCost: 1000, // 100% de BAJA -> Ancla Pareto
          costBenefitScore: 2.5,
        }),
      ],
    };

    const result = diagnoseBudgetPressure(8000, blocks, 0);

    // Pesos sobre RD$ 8,000
    expect(result.blocks.ALTA.weightOfBudgetPercent).toBe(56.25);
    expect(result.blocks.MEDIA.weightOfBudgetPercent).toBe(48.75);
    expect(result.blocks.BAJA.weightOfBudgetPercent).toBe(12.5);

    // Sin alerta de compresión vital (56.25% <= 65%)
    expect(result.vitalPressurePercent).toBe(56.25);
    expect(result.hasVitalCompressionAlert).toBe(false);

    // Densidad promedio C/B por bloque
    expect(result.blocks.ALTA.averageCostBenefitDensity).toBe(9);
    expect(result.blocks.MEDIA.averageCostBenefitDensity).toBe(7.5);
    expect(result.blocks.BAJA.averageCostBenefitDensity).toBe(2.5);

    // Pareto (> 50% estricto)
    expect(result.blocks.ALTA.paretoAnchors).toHaveLength(1);
    expect(result.blocks.ALTA.paretoAnchors[0]?.productName).toBe(
      "Canasta Vital Base",
    );
    expect(result.blocks.ALTA.paretoAnchors[0]?.shareOfBlockPercent).toBe(66.67);
    expect(result.blocks.MEDIA.paretoAnchors).toHaveLength(0);
    expect(result.blocks.BAJA.paretoAnchors).toHaveLength(1);
    expect(result.allParetoAnchors).toHaveLength(2);
  });

  it("dispara alerta de compresión vital cuando el bloque ALTA supera el 65% del presupuesto", () => {
    const blocks: Pick<GroupedShoppingBlocks, "ALTA" | "MEDIA" | "BAJA"> = {
      ALTA: [
        makeScoredItem({
          productId: "01950a1b-7c3e-7000-8000-000000000001",
          productName: "Canasta Vital",
          priority: "ALTA",
          totalCost: 5300, // 66.25% de 8000 -> Alerta
          costBenefitScore: 9.0,
        }),
      ],
      MEDIA: [],
      BAJA: [],
    };

    const result = diagnoseBudgetPressure(8000, blocks, 0);

    expect(result.vitalPressurePercent).toBe(66.25);
    expect(result.hasVitalCompressionAlert).toBe(true);
    expect(result.blocks.MEDIA.averageCostBenefitDensity).toBe(0);
    expect(result.blocks.BAJA.averageCostBenefitDensity).toBe(0);
  });

  it("aplica el margen de variación de precios al evaluar la alerta de compresión vital", () => {
    const blocks: Pick<GroupedShoppingBlocks, "ALTA" | "MEDIA" | "BAJA"> = {
      ALTA: [
        makeScoredItem({
          productId: "01950a1b-7c3e-7000-8000-000000000001",
          productName: "Canasta Vital",
          priority: "ALTA",
          totalCost: 5100, // Sin buffer: 63.75% (OK). Con 3%: 5253 -> 65.66% (Alerta)
          costBenefitScore: 9.0,
        }),
      ],
      MEDIA: [],
      BAJA: [],
    };

    const withoutBuffer = diagnoseBudgetPressure(8000, blocks, 0);
    const withBuffer = diagnoseBudgetPressure(8000, blocks, 3);

    expect(withoutBuffer.hasVitalCompressionAlert).toBe(false);
    expect(withBuffer.vitalPressurePercent).toBe(65.66);
    expect(withBuffer.hasVitalCompressionAlert).toBe(true);
  });
});