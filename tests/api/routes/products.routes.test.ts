import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { createApp } from "../../../src/api/app";
import type { Product } from "../../../src/domain/shopping/shopping.types";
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

describe("API routes — /api/products", () => {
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

  it("ejecuta CRUD completo (POST, GET, PUT, DELETE)", async () => {
    const app = buildTestApp();

    const createRes = await app.handle(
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
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as Product;
    expect(created.id).toBe(UUID_ARROZ);

    const listRes = await app.handle(
      new Request("http://localhost/api/products"),
    );
    expect(listRes.status).toBe(200);
    expect(await listRes.json()).toHaveLength(1);

    const getRes = await app.handle(
      new Request(`http://localhost/api/products/${UUID_ARROZ}`),
    );
    expect(getRes.status).toBe(200);
    expect(((await getRes.json()) as Product).name).toBe("Arroz 10 lb");

    const updateRes = await app.handle(
      jsonRequest(`/api/products/${UUID_ARROZ}`, "PUT", {
        name: "Arroz 10 lb Selecto",
        functionalCategory: "granos",
        unitOfMeasure: "paquete",
        unitPrice: 425,
        yieldDays: 15,
        impactLevel: "CRITICO",
      }),
    );
    expect(updateRes.status).toBe(200);
    expect(((await updateRes.json()) as Product).unitPrice).toBe(425);

    const deleteRes = await app.handle(
      new Request(`http://localhost/api/products/${UUID_ARROZ}`, {
        method: "DELETE",
      }),
    );
    expect(deleteRes.status).toBe(204);
  });

  it("devuelve 400 ante datos inválidos y 404 para IDs inexistentes", async () => {
    const app = buildTestApp();

    const badRes = await app.handle(
      jsonRequest("/api/products", "POST", {
        name: "Inválido",
        functionalCategory: "granos",
        unitOfMeasure: "paquete",
        unitPrice: 100,
        yieldDays: 0,
        impactLevel: "CRITICO",
      }),
    );
    expect(badRes.status).toBe(400);

    const notFoundRes = await app.handle(
      new Request(`http://localhost/api/products/${UUID_INEXISTENTE}`),
    );
    expect(notFoundRes.status).toBe(404);
  });
});
