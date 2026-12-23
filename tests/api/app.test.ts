import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { z } from "zod";
import { createApp } from "../../src/api/app";
import { conflict, notFound } from "../../src/api/errors/http-error";
import type { DbClient } from "../../src/infrastructure/db/db.client";
import { createCyclesRepository } from "../../src/infrastructure/db/repositories/cycles.repository";
import { createInventoryRepository } from "../../src/infrastructure/db/repositories/inventory.repository";
import { createProductsRepository } from "../../src/infrastructure/db/repositories/products.repository";
import { createTestDb } from "../infrastructure/db/test-db.helper";

describe("API setup — /health y errorHandlerPlugin", () => {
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

  it("GET /health responde 200 OK con status y timestamp", async () => {
    const app = buildTestApp();
    const res = await app.handle(new Request("http://localhost/health"));
    const body = (await res.json()) as { status: string; timestamp: string };

    expect(res.status).toBe(200);
    expect(body.status).toBe("ok");
    expect(typeof body.timestamp).toBe("string");
  });

  it("devuelve 404 con contrato JSON uniforme para rutas inexistentes", async () => {
    const app = buildTestApp();
    const res = await app.handle(new Request("http://localhost/no-existe"));
    const body = (await res.json()) as { error: { code: string } };

    expect(res.status).toBe(404);
    expect(body.error.code).toBe("NOT_FOUND");
  });

  it("formatea HttpError (404/409), ZodError (400) y errores inesperados (500)", async () => {
    const app = buildTestApp()
      .get("/test-404", () => {
        throw notFound("Producto no encontrado");
      })
      .get("/test-409", () => {
        throw conflict("Conflicto de integridad");
      })
      .get("/test-zod", () => {
        z.object({ budgetCap: z.number().positive() }).parse({ budgetCap: -5 });
      })
      .get("/test-500", () => {
        throw new Error("Fallo inesperado");
      });

    const res404 = await app.handle(new Request("http://localhost/test-404"));
    expect(res404.status).toBe(404);
    expect(await res404.json()).toEqual({
      error: { code: "NOT_FOUND", message: "Producto no encontrado" },
    });

    const res409 = await app.handle(new Request("http://localhost/test-409"));
    expect(res409.status).toBe(409);
    expect(await res409.json()).toEqual({
      error: { code: "CONFLICT", message: "Conflicto de integridad" },
    });

    const resZod = await app.handle(new Request("http://localhost/test-zod"));
    const zodBody = (await resZod.json()) as {
      error: { code: string; details: readonly { path: string }[] };
    };
    expect(resZod.status).toBe(400);
    expect(zodBody.error.code).toBe("VALIDATION_ERROR");
    expect(zodBody.error.details[0]?.path).toBe("body.budgetCap");

    const res500 = await app.handle(new Request("http://localhost/test-500"));
    expect(res500.status).toBe(500);
    expect(await res500.json()).toEqual({
      error: { code: "INTERNAL_ERROR", message: "Error interno del servidor" },
    });
  });
});
