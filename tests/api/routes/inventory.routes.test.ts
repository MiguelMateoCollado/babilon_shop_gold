import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { createApp } from "../../../src/api/app";
import type { DbClient } from "../../../src/infrastructure/db/db.client";
import { createCyclesRepository } from "../../../src/infrastructure/db/repositories/cycles.repository";
import { createInventoryRepository } from "../../../src/infrastructure/db/repositories/inventory.repository";
import { createProductsRepository } from "../../../src/infrastructure/db/repositories/products.repository";
import { createTestDb } from "../../infrastructure/db/test-db.helper";

const UUID_ARROZ = "01950a1b-7c3e-7000-8000-000000000001";
const UUID_INEXISTENTE = "01950a1b-7c3e-7000-8000-000000000999";

const jsonRequest = (path: string, method: string, body?: unknown) =>
  new Request(`http://localhost${path}`, {
    method,
    headers: { "content-type": "application/json" },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });

describe("API routes — /api/inventory", () => {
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

  it("rechaza con 404 el upsert si el producto no existe en catálogo", async () => {
    const app = buildTestApp();

    const res = await app.handle(
      jsonRequest(`/api/inventory/${UUID_INEXISTENTE}`, "PUT", {
        currentQuantity: 2,
      }),
    );
    expect(res.status).toBe(404);
  });

  it("registra/actualiza inventario y lo elimina en cascada al borrar el producto", async () => {
    const app = buildTestApp();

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

    const upsertRes = await app.handle(
      jsonRequest(`/api/inventory/${UUID_ARROZ}`, "PUT", {
        currentQuantity: 3,
      }),
    );
    expect(upsertRes.status).toBe(200);
    expect(await upsertRes.json()).toEqual({
      productId: UUID_ARROZ,
      currentQuantity: 3,
    });

    const listRes = await app.handle(
      new Request("http://localhost/api/inventory"),
    );
    expect(listRes.status).toBe(200);
    expect(await listRes.json()).toHaveLength(1);

    await app.handle(
      new Request(`http://localhost/api/products/${UUID_ARROZ}`, {
        method: "DELETE",
      }),
    );

    const afterDeleteRes = await app.handle(
      new Request("http://localhost/api/inventory"),
    );
    expect(await afterDeleteRes.json()).toEqual([]);
  });
});
