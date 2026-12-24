import { asc, eq } from "drizzle-orm";
import type { LibSQLDatabase } from "drizzle-orm/libsql";
import type { ProductsRepository } from "./types/repositories-types";
import {
  mapDomainProductToInsert,
  mapDomainProductToUpdate,
  mapProductRowToDomain,
} from "../mappers/product.db-mapper";
import { productsTable } from "../schema/products.table";
export const createProductsRepository = (
  db: LibSQLDatabase,
): ProductsRepository => ({
  findAll: async () => {
    const rows = await db
      .select()
      .from(productsTable)
      .orderBy(asc(productsTable.name));
    return rows.map(mapProductRowToDomain);
  },

  findById: async (id) => {
    const [row] = await db
      .select()
      .from(productsTable)
      .where(eq(productsTable.id, id))
      .limit(1);
    return row ? mapProductRowToDomain(row) : null;
  },

  create: async (product) => {
    const [created] = await db
      .insert(productsTable)
      .values(mapDomainProductToInsert(product))
      .returning();
    if (!created) {
      throw new Error(`No se pudo crear el producto ${product.id}`);
    }
    return mapProductRowToDomain(created);
  },

  update: async (id, data) => {
    const [updated] = await db
      .update(productsTable)
      .set(mapDomainProductToUpdate(data))
      .where(eq(productsTable.id, id))
      .returning();
    return updated ? mapProductRowToDomain(updated) : null;
  },

  remove: async (id) => {
    const deleted = await db
      .delete(productsTable)
      .where(eq(productsTable.id, id))
      .returning({ id: productsTable.id });
    return deleted.length > 0;
  },
});
