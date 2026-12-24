import { integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";
import type {
  PriorityBlock,
  ShoppingItemStatus,
} from "../../../domain/shopping/shopping.types";
import { cyclesTable } from "./cycles.table";

export const cycleItemsTable = sqliteTable("cycle_items", {
  id: text("id").primaryKey(),
  cycleId: text("cycle_id")
    .notNull()
    .references(() => cyclesTable.id, { onDelete: "cascade" }),
  productId: text("product_id").notNull(),
  productName: text("product_name").notNull(),
  functionalCategory: text("functional_category").notNull(),
  priority: text("priority").$type<PriorityBlock>().notNull(),
  netQuantity: real("net_quantity").notNull(),
  unitPrice: real("unit_price").notNull(),
  totalCost: real("total_cost").notNull(),
  costBenefitScore: real("cost_benefit_score").notNull(),
  status: text("status").$type<ShoppingItemStatus>().notNull(),
  isPurchased: integer("is_purchased", { mode: "boolean" })
    .notNull()
    .default(false),
  purchasedAt: integer("purchased_at", { mode: "timestamp" }),
});

export type CycleItemRow = typeof cycleItemsTable.$inferSelect;
export type NewCycleItemRow = typeof cycleItemsTable.$inferInsert;