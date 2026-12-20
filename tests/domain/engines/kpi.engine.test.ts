import { describe, expect, it } from "bun:test";
import {
  calculateAccumulatedImpact,
  calculateCartQualityScore,
  calculateCycleKpis,
  distributeSurplus,
} from "../../../src/domain/engines/kpi.engine";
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

describe("kpi.engine — distributeSurplus & calculateAccumulatedImpact", () => {
  it("reparte exactamente RD$ 400 en 30% Ahorro (+120) y 70% Deuda (+280)", () => {
    const distribution = distributeSurplus(400, 30, 70);

    expect(distribution.surplus).toBe(400);
    expect(distribution.savingsAmount).toBe(120);
    expect(distribution.debtAmount).toBe(280);
  });

  it("devuelve RD$ 0 en ambos destinos cuando no hay sobrante", () => {
    const distribution = distributeSurplus(0, 30, 70);

    expect(distribution.savingsAmount).toBe(0);
    expect(distribution.debtAmount).toBe(0);
  });

  it("acumula correctamente el Acelerador Babilónico a lo largo de múltiples ciclos", () => {
    const history = [
      distributeSurplus(300, 30, 70), // 90 ahorro, 210 deuda
      distributeSurplus(500, 20, 80), // 100 ahorro, 400 deuda
    ];
    const current = distributeSurplus(400, 30, 70); // 120 ahorro, 280 deuda

    const impact = calculateAccumulatedImpact(history, current);

    expect(impact.totalCycles).toBe(3);
    expect(impact.accumulatedSavings).toBe(310);
    expect(impact.accumulatedDebt).toBe(890);
    expect(impact.totalAccumulatedSurplus).toBe(1200);
  });
});

describe("kpi.engine — calculateCycleKpis", () => {
  it("calcula los 5 KPIs exactos del escenario maestro optimizado (RD$ 7,600 de RD$ 8,000)", () => {
    const blocks: Pick<GroupedShoppingBlocks, "ALTA" | "MEDIA" | "BAJA"> = {
      ALTA: [
        makeScoredItem({
          productId: "01950a1b-7c3e-7000-8000-000000000001",
          productName: "Canasta Vital Optimizada",
          priority: "ALTA",
          totalCost: 4350, // 4500 - 150 por sustitución de aceite
          costBenefitScore: 9.2,
        }),
      ],
      MEDIA: [
        makeScoredItem({
          productId: "01950a1b-7c3e-7000-8000-000000000002",
          productName: "Detergente y Limpieza",
          priority: "MEDIA",
          totalCost: 3250,
          costBenefitScore: 8.2,
        }),
        makeScoredItem({
          productId: "01950a1b-7c3e-7000-8000-000000000003",
          productName: "Salsa gourmet",
          priority: "MEDIA",
          totalCost: 650,
          costBenefitScore: 4.5,
          status: "podado", // excluido del costo final
        }),
      ],
      BAJA: [
        makeScoredItem({
          productId: "01950a1b-7c3e-7000-8000-000000000004",
          productName: "Refrescos y snacks",
          priority: "BAJA",
          totalCost: 1000,
          costBenefitScore: 2.5,
          status: "podado", // excluido del costo final
        }),
      ],
    };

    const kpis = calculateCycleKpis({
      budgetCap: 8000,
      blocks,
      priceBufferPercent: 0,
      savingsPercent: 30,
      debtPercent: 70,
    });

    expect(kpis.surplusRatePercent).toBe(5);
    expect(kpis.vitalCoveragePercent).toBe(100);
    expect(kpis.isDeficientPurchase).toBe(false);
    expect(kpis.vitalPressurePercent).toBe(54.4);
    expect(kpis.cartQualityScore).toBe(8.77); // (4350*9.2 + 3250*8.2) / 7600
    expect(kpis.surplusDistribution.savingsAmount).toBe(120);
    expect(kpis.surplusDistribution.debtAmount).toBe(280);
    expect(kpis.accumulatedImpact.totalAccumulatedSurplus).toBe(400);
  });

  it("marca compra deficiente cuando la Cobertura Vital es menor al 100%", () => {
    const blocks: Pick<GroupedShoppingBlocks, "ALTA" | "MEDIA" | "BAJA"> = {
      ALTA: [
        makeScoredItem({
          productId: "01950a1b-7c3e-7000-8000-000000000001",
          productName: "Canasta Vital",
          priority: "ALTA",
          totalCost: 5000,
          costBenefitScore: 9.0,
        }),
      ],
      MEDIA: [],
      BAJA: [],
    };

    const kpis = calculateCycleKpis({
      budgetCap: 4000,
      blocks,
      priceBufferPercent: 0,
      savingsPercent: 30,
      debtPercent: 70,
    });

    expect(kpis.vitalCoveragePercent).toBe(80);
    expect(kpis.isDeficientPurchase).toBe(true);
    expect(kpis.surplusRatePercent).toBe(0);
    expect(kpis.surplusDistribution.surplus).toBe(0);
  });

  it("devuelve 0 en calidad del carrito si no hay ítems aprobados", () => {
    expect(calculateCartQualityScore([])).toBe(0);
  });
});