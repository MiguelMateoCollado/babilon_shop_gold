import { describe, expect, it } from "bun:test";
import { planShoppingCycle } from "../../../../src/domain/shopping/shopping.service";
import {
  mapCycleRowToDomain,
  mapCycleRowToSurplusDistribution,
  mapPlanToCycleInsertPayload,
} from "../../../../src/infrastructure/db/mappers/cycle.db-mapper";

const UUID_ARROZ = "01950a1b-7c3e-7000-8000-000000000001";
const START_DATE = new Date("2026-12-01T00:00:00.000Z");

describe("cycle.db-mapper", () => {
  it("convierte un ShoppingCyclePlan a payload de inserción con snapshot de ítems limpio", () => {
    const planResult = planShoppingCycle({
      cycle: {
        budgetCap: 8000,
        horizonDays: 15,
        priceBufferPercent: 0,
        savingsPercent: 30,
        debtPercent: 70,
        cycleStartDate: START_DATE,
      },
      products: [
        {
          id: UUID_ARROZ,
          name: "Arroz 10 lb",
          functionalCategory: "granos",
          unitOfMeasure: "paquete",
          unitPrice: 400,
          yieldDays: 15,
          impactLevel: "CRITICO",
        },
      ],
      inventory: [],
    });

    expect(planResult.ok).toBe(true);
    if (!planResult.ok) return;

    let seq = 0;
    const ids = [
      "01950a1b-7c3e-7000-8000-000000000090",
      "01950a1b-7c3e-7000-8000-000000000091",
    ] as const;
    const payload = mapPlanToCycleInsertPayload(
      planResult.data,
      () => ids[seq++] ?? "01950a1b-7c3e-7000-8000-000000000099",
    );

    expect(payload.cycle.id).toBe(ids[0]);
    expect(payload.cycle.budgetCap).toBe(8000);
    expect(payload.cycle.surplus).toBe(7600);
    expect(payload.cycle.savingsAmount).toBe(2280);
    expect(payload.cycle.debtAmount).toBe(5320);

    expect(payload.items).toHaveLength(1);
    expect(payload.items[0]?.id).toBe(ids[1]);
    expect(payload.items[0]?.cycleId).toBe(ids[0]);
    expect(payload.items[0]?.productName).toBe("Arroz 10 lb");
    expect("yieldDays" in (payload.items[0] ?? {})).toBe(false);
    expect("dailyCost" in (payload.items[0] ?? {})).toBe(false);
    expect("coveragePercent" in (payload.items[0] ?? {})).toBe(false);
  });

  it("extrae solo los 5 campos de SurplusDistribution y traduce una fila completa a dominio", () => {
    const row = {
      id: "01950a1b-7c3e-7000-8000-000000000010",
      cycleStartDate: START_DATE,
      budgetCap: 8000,
      horizonDays: 15,
      priceBufferPercent: 0,
      savingsPercent: 30,
      debtPercent: 70,
      deficitStrategy: "poda_secuencial" as const,
      finalStatus: "SOBRANTE" as const,
      totalAllocated: 7600,
      surplus: 400,
      savingsAmount: 120,
      debtAmount: 280,
      vitalCoveragePercent: 100,
      vitalPressurePercent: 54.4,
      cartQualityScore: 8.77,
      createdAt: START_DATE,
    };

    const surplus = mapCycleRowToSurplusDistribution(row);
    expect(surplus).toEqual({
      surplus: 400,
      savingsPercent: 30,
      debtPercent: 70,
      savingsAmount: 120,
      debtAmount: 280,
    });
    expect(Object.keys(surplus)).toHaveLength(5);

    const domainCycle = mapCycleRowToDomain(row, []);
    expect(domainCycle.finalStatus).toBe("SOBRANTE");
    expect(domainCycle.items).toEqual([]);
  });
});
