import { integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { productsTable } from "./products.table";

export const inventoryTable = sqliteTable("inventory_items", {
  productId: text("product_id")
    .primaryKey()
    .references(() => productsTable.id, { onDelete: "cascade" }),
  currentQuantity: real("current_quantity").notNull(),
  expirationDate: integer("expiration_date", { mode: "timestamp" }),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export type InventoryRow = typeof inventoryTable.$inferSelect;
export type NewInventoryRow = typeof inventoryTable.$inferInsert;
