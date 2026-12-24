import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { createApp } from "../../../src/api/app";
import type { CreateCycleResponse } from "../../../src/api/routes/types/cycles-routes.types";
import type { ActiveCycleChecklist } from "../../../src/infrastructure/db/repositories/types/repositories-types";
import type { DbClient } from "../../../src/infrastructure/db/db.client";
import { createCyclesRepository } from "../../../src/infrastructure/db/repositories/cycles.repository";
import { createInventoryRepository } from "../../../src/infrastructure/db/repositories/inventory.repository";
import { createProductsRepository } from "../../../src/infrastructure/db/repositories/products.repository";
import { createTestDb } from "../../infrastructure/db/test-db.helper";

const UUID_ARROZ = "01950a1b-7c3e-7000-8000-000000000001";
const UUID_MISSING = "01950a1b-7c3e-7000-8000-000000000999";

const jsonRequest = (path: string, method: string, body?: unknown) =>
  new Request(`http://localhost${path}`, {
    method,
    headers: { "content-type": "application/json" },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });

describe("API routes — /api/cycles/active y checklist PATCH", () => {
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

  it("devuelve 404 si no hay ciclo activo y 200 con ítems filtrados cuando existe", async () => {
    const app = buildTestApp();

    const emptyRes = await app.handle(
      new Request("http://localhost/api/cycles/active"),
    );
    expect(emptyRes.status).toBe(404);

    await app.handle(
      jsonRequest("/api/products", "POST", {
        id: UUID_ARROZ,
        name: "Arroz 10 lb",
        functionalCategory: "granos",
        unitOfMeasure: "paquete",
        unitPrice: 400,
        yieldDays: 15,
        impactLevel: "CRITICO",
      }),
    );

    const createRes = await app.handle(
      jsonRequest("/api/cycles", "POST", {
        budgetCap: 8000,
        horizonDays: 15,
        priceBufferPercent: 0,
        savingsPercent: 30,
        debtPercent: 70,
      }),
    );
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as CreateCycleResponse;

    const activeRes = await app.handle(
      new Request("http://localhost/api/cycles/active"),
    );
    expect(activeRes.status).toBe(200);
    const active = (await activeRes.json()) as ActiveCycleChecklist;
    expect(active.cycleId).toBe(created.cycle.id);
    expect(active.items.every((i) => i.status === "aprobado" || i.status === "sustituido")).toBe(true);

    const firstItem = active.items[0];
    expect(firstItem).toBeDefined();
    if (!firstItem) return;

    const patchTrue = await app.handle(
      jsonRequest(
        `/api/cycles/${active.cycleId}/items/${firstItem.id}/purchase`,
        "PATCH",
        { isPurchased: true },
      ),
    );
    expect(patchTrue.status).toBe(200);
    const patchedBody = (await patchTrue.json()) as { isPurchased: boolean; purchasedAt: string | null };
    expect(patchedBody.isPurchased).toBe(true);
    expect(patchedBody.purchasedAt).not.toBeNull();

    // Idempotencia al desmarcar
    const patchFalse = await app.handle(
      jsonRequest(
        `/api/cycles/${active.cycleId}/items/${firstItem.id}/purchase`,
        "PATCH",
        { isPurchased: false },
      ),
    );
    expect(patchFalse.status).toBe(200);
    expect(((await patchFalse.json()) as { isPurchased: boolean }).isPurchased).toBe(false);

    // 404 para ítem inexistente
    const missingPatch = await app.handle(
      jsonRequest(
        `/api/cycles/${active.cycleId}/items/${UUID_MISSING}/purchase`,
        "PATCH",
        { isPurchased: true },
      ),
    );
    expect(missingPatch.status).toBe(404);
  });
});