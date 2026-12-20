import { describe, expect, it } from "bun:test";
import {
  calculateCartQualityScore,
  mapCycleToKpis,
} from "../../../../src/domain/shopping/kpi/kpi.mapper";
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

describe("kpi.mapper — mapCycleToKpis", () => {
  it("calcula los 5 KPIs exactos del escenario maestro optimizado (RD$ 7,600 de RD$ 8,000)", () => {
    const blocks: Pick<GroupedShoppingBlocks, "ALTA" | "MEDIA" | "BAJA"> = {
      ALTA: [
        makeItem({
          productId: "01950a1b-7c3e-7000-8000-000000000001",
          productName: "Canasta Vital Optimizada",
          priority: "ALTA",
          totalCost: 4350,
          costBenefitScore: 9.2,
        }),
      ],
      MEDIA: [
        makeItem({
          productId: "01950a1b-7c3e-7000-8000-000000000002",
          productName: "Detergente y Limpieza",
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
          status: "podado",
        }),
      ],
      BAJA: [
        makeItem({
          productId: "01950a1b-7c3e-7000-8000-000000000004",
          productName: "Refrescos y snacks",
          priority: "BAJA",
          totalCost: 1000,
          costBenefitScore: 2.5,
          status: "podado",
        }),
      ],
    };

    const kpis = mapCycleToKpis({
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
    expect(kpis.cartQualityScore).toBe(8.77);
    expect(kpis.surplusDistribution.savingsAmount).toBe(120);
    expect(kpis.surplusDistribution.debtAmount).toBe(280);
    expect(kpis.accumulatedImpact.totalAccumulatedSurplus).toBe(400);
  });

  it("marca compra deficiente cuando la Cobertura Vital es menor al 100%", () => {
    const blocks: Pick<GroupedShoppingBlocks, "ALTA" | "MEDIA" | "BAJA"> = {
      ALTA: [
        makeItem({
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

    const kpis = mapCycleToKpis({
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