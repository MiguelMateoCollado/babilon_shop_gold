import { describe, expect, it } from "bun:test";
import dayjs from "dayjs";
import { planShoppingCycle } from "../../src/domain/shopping.service";
import type { Product } from "../../src/domain/shopping.types";

const UUID_CANASTA = "01950a1b-7c3e-7000-8000-000000000001";
const UUID_ACEITE = "01950a1b-7c3e-7000-8000-000000000002";
const UUID_ACEITE_ALT = "01950a1b-7c3e-7000-8000-000000000003";
const UUID_DETERGENTE = "01950a1b-7c3e-7000-8000-000000000004";
const UUID_SALSA = "01950a1b-7c3e-7000-8000-000000000005";
const UUID_REFRESCO = "01950a1b-7c3e-7000-8000-000000000006";

describe("shopping.service — Integración End-to-End", () => {
  it("CA-03: Escenario Maestro (RD$ 8,000 -> Costo Final RD$ 7,600 -> Sobrante RD$ 400 -> +120 Ahorro / +280 Deuda)", () => {
    const products: Product[] = [
      {
        id: UUID_CANASTA,
        name: "Canasta Vital Base",
        functionalCategory: "granos",
        unitOfMeasure: "paquete",
        unitPrice: 3000,
        yieldDays: 15,
        impactLevel: "CRITICO",
      },
      {
        id: UUID_ACEITE,
        name: "Aceite Comercial",
        functionalCategory: "aceites",
        unitOfMeasure: "unidad",
        unitPrice: 1500,
        yieldDays: 15,
        impactLevel: "CRITICO",
      },
      {
        id: UUID_DETERGENTE,
        name: "Detergente y Limpieza",
        functionalCategory: "limpieza",
        unitOfMeasure: "unidad",
        unitPrice: 3250,
        yieldDays: 90,
        impactLevel: "OPERATIVO",
      },
      {
        id: UUID_SALSA,
        name: "Salsa gourmet",
        functionalCategory: "condimentos",
        unitOfMeasure: "unidad",
        unitPrice: 650,
        yieldDays: 15,
        impactLevel: "PRESCINDIBLE",
      },
      {
        id: UUID_REFRESCO,
        name: "Refrescos y snacks",
        functionalCategory: "bebidas",
        unitOfMeasure: "paquete",
        unitPrice: 1000,
        yieldDays: 15,
        impactLevel: "PRESCINDIBLE",
      },
    ];

    const substituteCatalog: Product[] = [
      {
        id: UUID_ACEITE_ALT,
        name: "Aceite Marca Propia",
        functionalCategory: "aceites",
        unitOfMeasure: "unidad",
        unitPrice: 1350, // Ahorro de RD$ 150
        yieldDays: 15,
        impactLevel: "CRITICO",
      },
    ];

    const result = planShoppingCycle({
      cycle: {
        budgetCap: 8000,
        horizonDays: 15,
        priceBufferPercent: 0,
        savingsPercent: 30,
        debtPercent: 70,
        deficitStrategy: "poda_secuencial",
        cycleStartDate: dayjs("2026-12-01").toDate(),
      },
      products,
      inventory: [],
      substituteCatalog,
      scoringOptions: {
        priorityOverrides: {
          [UUID_SALSA]: "MEDIA", // Salsa gourmet entra en MEDIA como en el escenario maestro
        },
      },
      applyFunctionalSubstitutions: true,
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const { data } = result;

    // 1. Cascada inicial detecta RD$ 9,400 y déficit operativo de RD$ 1,400
    expect(data.initialCascade.costs.totalProjectedCost).toBe(9400);
    expect(data.initialCascade.status).toBe("DEFICIT_OPERATIVO");
    expect(data.initialCascade.totalDeficit).toBe(1400);

    // 2. Optimización poda Refrescos (BAJA) y Salsa gourmet (MEDIA) + sustituye Aceite (-RD$ 150)
    expect(data.optimization.prunedItems).toHaveLength(2);
    expect(data.optimization.appliedSubstitutions).toHaveLength(1);
    expect(data.optimization.appliedSubstitutions[0]?.totalSavings).toBe(150);

    // 3. Cascada final: RD$ 7,600 con sobrante de RD$ 400
    expect(data.finalCascade.status).toBe("SOBRANTE");
    expect(data.finalCascade.totalAllocated).toBe(7600);
    expect(data.finalCascade.surplus).toBe(400);

    // 4. KPIs y Distribuidor Babilónico
    expect(data.kpis.vitalCoveragePercent).toBe(100);
    expect(data.kpis.isDeficientPurchase).toBe(false);
    expect(data.kpis.surplusRatePercent).toBe(5);
    expect(data.kpis.vitalPressurePercent).toBe(54.4);
    expect(data.kpis.surplusDistribution.savingsAmount).toBe(120);
    expect(data.kpis.surplusDistribution.debtAmount).toBe(280);
    expect(data.kpis.accumulatedImpact.totalAccumulatedSurplus).toBe(400);
  });

  it("CA-01: rechaza en la frontera (Fail-Fast) cuando % Ahorro + % Deuda !== 100", () => {
    const result = planShoppingCycle({
      cycle: {
        budgetCap: 8000,
        horizonDays: 15,
        savingsPercent: 40,
        debtPercent: 70,
      },
      products: [],
      inventory: [],
    });

    expect(result.ok).toBe(false);
    if (result.ok) return;

    expect(result.errors.length).toBeGreaterThan(0);
    expect(result.errors[0]?.path).toContain("savingsPercent");
  });
});