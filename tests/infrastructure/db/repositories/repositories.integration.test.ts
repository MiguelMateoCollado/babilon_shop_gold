import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { planShoppingCycle } from "../../../../src/domain/shopping/shopping.service";
import type { Product } from "../../../../src/domain/shopping/shopping.types";
import type { DbClient } from "../../../../src/infrastructure/db/db.client";
import { createCyclesRepository } from "../../../../src/infrastructure/db/repositories/cycles.repository";
import { createInventoryRepository } from "../../../../src/infrastructure/db/repositories/inventory.repository";
import { createProductsRepository } from "../../../../src/infrastructure/db/repositories/products.repository";
import { createTestDb } from "../test-db.helper";

const UUID_ARROZ = "01950a1b-7c3e-7000-8000-000000000001";
const START_DATE = new Date("2026-12-01T00:00:00.000Z");

const ARROZ: Product = {
  id: UUID_ARROZ,
  name: "Arroz 10 lb",
  functionalCategory: "granos",
  unitOfMeasure: "paquete",
  unitPrice: 400,
  yieldDays: 15,
  impactLevel: "CRITICO",
};

describe("Drizzle repositories (integration :memory:)", () => {
  let testDb: DbClient;

  beforeEach(async () => {
    testDb = await createTestDb();
  });

  afterEach(() => {
    testDb.close();
  });

  it("ejecuta CRUD de productos y borra su inventario en cascada (ON DELETE CASCADE)", async () => {
    const productsRepo = createProductsRepository(testDb.db);
    const inventoryRepo = createInventoryRepository(testDb.db);

    const created = await productsRepo.create(ARROZ);
    expect(created).toEqual(ARROZ);

    await inventoryRepo.upsert({ productId: UUID_ARROZ, currentQuantity: 2 });
    const updatedInv = await inventoryRepo.upsert({
      productId: UUID_ARROZ,
      currentQuantity: 5,
    });
    expect(updatedInv.currentQuantity).toBe(5);

    const removed = await productsRepo.remove(UUID_ARROZ);
    expect(removed).toBe(true);
    expect(await productsRepo.findById(UUID_ARROZ)).toBeNull();
    expect(await inventoryRepo.findByProductId(UUID_ARROZ)).toBeNull();
  });

  it("persiste un ciclo con snapshot inmutable incluso tras borrar el producto y devuelve historial de sobrantes", async () => {
    const productsRepo = createProductsRepository(testDb.db);
    const cyclesRepo = createCyclesRepository(testDb.db);

    await productsRepo.create(ARROZ);

    const planResult = planShoppingCycle({
      cycle: {
        budgetCap: 8000,
        horizonDays: 15,
        priceBufferPercent: 0,
        savingsPercent: 30,
        debtPercent: 70,
        cycleStartDate: START_DATE,
      },
      products: [ARROZ],
      inventory: [],
    });

    expect(planResult.ok).toBe(true);
    if (!planResult.ok) return;

    const savedCycle = await cyclesRepo.createFromPlan(planResult.data);
    expect(savedCycle.items).toHaveLength(1);
    expect(savedCycle.surplus).toBe(7600);

    // Borrar el producto del catálogo NO altera el snapshot histórico (CA-08)
    await productsRepo.remove(UUID_ARROZ);

    const fetched = await cyclesRepo.findByIdWithItems(savedCycle.id);
    expect(fetched?.items).toHaveLength(1);
    expect(fetched?.items?.[0]?.productName).toBe("Arroz 10 lb");

    const history = await cyclesRepo.getSurplusHistory();
    expect(history).toEqual([
      {
        surplus: 7600,
        savingsPercent: 30,
        debtPercent: 70,
        savingsAmount: 2280,
        debtAmount: 5320,
      },
    ]);
  });
});
