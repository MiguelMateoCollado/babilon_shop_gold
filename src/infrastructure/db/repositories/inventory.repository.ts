import { eq } from "drizzle-orm";
import type { LibSQLDatabase } from "drizzle-orm/libsql";
import type { InventoryRepository } from "./types/repositories-types";
import {
  mapDomainInventoryToUpsert,
  mapInventoryRowToDomain,
} from "../mappers/inventory.db-mapper";
import { inventoryTable } from "../schema/inventory.table";
export const createInventoryRepository = (
  db: LibSQLDatabase,
): InventoryRepository => ({
  findAll: async () => {
    const rows = await db.select().from(inventoryTable);
    return rows.map(mapInventoryRowToDomain);
  },

  findByProductId: async (productId) => {
    const [row] = await db
      .select()
      .from(inventoryTable)
      .where(eq(inventoryTable.productId, productId))
      .limit(1);
    return row ? mapInventoryRowToDomain(row) : null;
  },

  upsert: async (item) => {
    const payload = mapDomainInventoryToUpsert(item);
    const [saved] = await db
      .insert(inventoryTable)
      .values(payload)
      .onConflictDoUpdate({
        target: inventoryTable.productId,
        set: {
          currentQuantity: payload.currentQuantity,
          expirationDate: payload.expirationDate,
          updatedAt: payload.updatedAt,
        },
      })
      .returning();

    if (!saved) {
      throw new Error(
        `No se pudo guardar el inventario para el producto ${item.productId}`,
      );
    }
    return mapInventoryRowToDomain(saved);
  },

  removeByProductId: async (productId) => {
    const deleted = await db
      .delete(inventoryTable)
      .where(eq(inventoryTable.productId, productId))
      .returning({ productId: inventoryTable.productId });
    return deleted.length > 0;
  },
});
