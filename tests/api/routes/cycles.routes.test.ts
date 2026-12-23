import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { createApp } from "../../../src/api/app";
import type {
  CreateCycleResponse,
  CyclesImpactResponse,
} from "../../../src/api/routes/types/cycles-routes.types";
import type { ShoppingCyclePlan } from "../../../src/domain/shopping/shopping.service";
import type { DbClient } from "../../../src/infrastructure/db/db.client";
import type { PersistedShoppingCycle } from "../../../src/infrastructure/db/mappers/types/cycle.db-types";
import { createCyclesRepository } from "../../../src/infrastructure/db/repositories/cycles.repository";
import { createInventoryRepository } from "../../../src/infrastructure/db/repositories/inventory.repository";
import { createProductsRepository } from "../../../src/infrastructure/db/repositories/products.repository";
import { createTestDb } from "../../infrastructure/db/test-db.helper";

const UUID_ARROZ = "01950a1b-7c3e-7000-8000-000000000001";
const UUID_POLLO = "01950a1b-7c3e-7000-8000-000000000002";
const UUID_HABICHUELAS = "01950a1b-7c3e-7000-8000-000000000003";
const UUID_AGUA = "01950a1b-7c3e-7000-8000-000000000004";
const UUID_AVENA = "01950a1b-7c3e-7000-8000-000000000005";
const UUID_DETERGENTE = "01950a1b-7c3e-7000-8000-000000000006";
const UUID_VEGETALES = "01950a1b-7c3e-7000-8000-000000000007";
const UUID_SALSA = "01950a1b-7c3e-7000-8000-000000000008";
const UUID_REFRESCO = "01950a1b-7c3e-7000-8000-000000000009";
const UUID_GALLETAS = "01950a1b-7c3e-7000-8000-000000000010";
const UUID_POLLO_ECON = "01950a1b-7c3e-7000-8000-000000000011";

const MASTER_PRODUCTS = [
  {
    id: UUID_ARROZ,
    name: "Arroz 10 lb",
    functionalCategory: "granos",
    unitOfMeasure: "paquete",
    unitPrice: 400,
    yieldDays: 15,
    impactLevel: "CRITICO",
  },
  {
    id: UUID_POLLO,
    name: "Pollo y Huevos",
    functionalCategory: "proteina",
    unitOfMeasure: "paquete",
    unitPrice: 1800,
    yieldDays: 15,
    impactLevel: "CRITICO",
  },
  {
    id: UUID_HABICHUELAS,
    name: "Habichuelas, Aceite, Víveres",
    functionalCategory: "base",
    unitOfMeasure: "paquete",
    unitPrice: 1600,
    yieldDays: 15,
    impactLevel: "CRITICO",
  },
  {
    id: UUID_AGUA,
    name: "Agua y Jabón básico",
    functionalCategory: "vital",
    unitOfMeasure: "paquete",
    unitPrice: 700,
    yieldDays: 15,
    impactLevel: "CRITICO",
  },
  {
    id: UUID_AVENA,
    name: "Avena y Leche",
    functionalCategory: "desayuno",
    unitOfMeasure: "paquete",
    unitPrice: 950,
    yieldDays: 15,
    impactLevel: "OPERATIVO",
  },
  {
    id: UUID_DETERGENTE,
    name: "Detergente y Cloro Galón",
    functionalCategory: "limpieza",
    unitOfMeasure: "unidad",
    unitPrice: 1100,
    yieldDays: 30,
    impactLevel: "OPERATIVO",
  },
  {
    id: UUID_VEGETALES,
    name: "Vegetales y Frutas",
    functionalCategory: "salud",
    unitOfMeasure: "paquete",
    unitPrice: 1200,
    yieldDays: 15,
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
    name: "Refrescos y Jugos",
    functionalCategory: "bebidas",
    unitOfMeasure: "paquete",
    unitPrice: 550,
    yieldDays: 15,
    impactLevel: "PRESCINDIBLE",
  },
  {
    id: UUID_GALLETAS,
    name: "Galletas y Snacks",
    functionalCategory: "snacks",
    unitOfMeasure: "paquete",
    unitPrice: 450,
    yieldDays: 15,
    impactLevel: "PRESCINDIBLE",
  },
] as const;

const jsonRequest = (path: string, method: string, body?: unknown) =>
  new Request(`http://localhost${path}`, {
    method,
    headers: { "content-type": "application/json" },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });

describe("API routes — /api/cycles (E2E Escenario Maestro)", () => {
  let testDb: DbClient;

  beforeEach(async () => {
    testDb = await createTestDb();
  });

  afterEach(() => {
    testDb.close();
  });

  const buildTestApp = () =>
    createApp({
      productsRepo: createProductsRepository(testDb.db),
      inventoryRepo: createInventoryRepository(testDb.db),
      cyclesRepo: createCyclesRepository(testDb.db),
    });

  it("ejecuta simulación, persistencia, snapshot inmutable e impacto acumulado del Escenario Maestro (RD$ 8,000)", async () => {
    const app = buildTestApp();

    // 1. Cargar catálogo vía HTTP
    for (const product of MASTER_PRODUCTS) {
      const res = await app.handle(
        jsonRequest("/api/products", "POST", product),
      );
      expect(res.status).toBe(201);
    }

    const cyclePayload = {
      cycle: {
        budgetCap: 8000,
        horizonDays: 15,
        priceBufferPercent: 0,
        savingsPercent: 30,
        debtPercent: 70,
        deficitStrategy: "poda_secuencial",
        cycleStartDate: "2026-12-01T00:00:00.000Z",
      },
      substituteCatalog: [
        {
          id: UUID_POLLO_ECON,
          name: "Pollo y Huevos Económico",
          functionalCategory: "proteina",
          unitOfMeasure: "paquete",
          unitPrice: 1650,
          yieldDays: 15,
          impactLevel: "CRITICO",
        },
      ],
      scoringOptions: {
        priorityOverrides: {
          [UUID_SALSA]: "MEDIA",
        },
      },
      applyFunctionalSubstitutions: true,
    };

    // 2. Simular sin persistir (POST /api/cycles/simulate)
    const simRes = await app.handle(
      jsonRequest("/api/cycles/simulate", "POST", cyclePayload),
    );
    expect(simRes.status).toBe(200);
    const simPlan = (await simRes.json()) as ShoppingCyclePlan;
    expect(simPlan.finalCascade.totalAllocated).toBe(7600);
    expect(simPlan.kpis.surplusDistribution.surplus).toBe(400);
    expect(simPlan.kpis.surplusDistribution.savingsAmount).toBe(120);
    expect(simPlan.kpis.surplusDistribution.debtAmount).toBe(280);

    // Confirmar que /simulate no persistió nada
    const listBefore = await app.handle(
      new Request("http://localhost/api/cycles"),
    );
    expect(await listBefore.json()).toHaveLength(0);

    // 3. Persistir ciclo (POST /api/cycles)
    const createRes = await app.handle(
      jsonRequest("/api/cycles", "POST", cyclePayload),
    );
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as CreateCycleResponse;
    expect(created.cycle.surplus).toBe(400);
    expect(created.cycle.savingsAmount).toBe(120);
    expect(created.cycle.debtAmount).toBe(280);

    // 4. Borrar un producto del catálogo no altera el snapshot histórico (CA-08)
    await app.handle(
      new Request(`http://localhost/api/products/${UUID_ARROZ}`, {
        method: "DELETE",
      }),
    );

    const detailRes = await app.handle(
      new Request(`http://localhost/api/cycles/${created.cycle.id}`),
    );
    expect(detailRes.status).toBe(200);
    const detail = (await detailRes.json()) as PersistedShoppingCycle;
    expect(detail.items?.some((item) => item.productId === UUID_ARROZ)).toBe(
      true,
    );

    // 5. Verificar Acelerador Babilónico Acumulado (GET /api/cycles/impact)
    const impactRes = await app.handle(
      new Request("http://localhost/api/cycles/impact"),
    );
    expect(impactRes.status).toBe(200);
    const impact = (await impactRes.json()) as CyclesImpactResponse;
    expect(impact.totalCycles).toBe(1);
    expect(impact.accumulatedSavings).toBe(120);
    expect(impact.accumulatedDebt).toBe(280);
    expect(impact.totalAccumulatedSurplus).toBe(400);
  });

  it("rechaza con 400 cuando savingsPercent + debtPercent !== 100 (CA-01)", async () => {
    const app = buildTestApp();

    const badRes = await app.handle(
      jsonRequest("/api/cycles/simulate", "POST", {
        budgetCap: 8000,
        horizonDays: 15,
        priceBufferPercent: 0,
        savingsPercent: 40,
        debtPercent: 70,
      }),
    );

    expect(badRes.status).toBe(400);
    const body = (await badRes.json()) as { error: { code: string } };
    expect(body.error.code).toBe("VALIDATION_ERROR");
  });
});
