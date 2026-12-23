import { integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";
import {
  IMPACT_LEVELS,
  UNITS_OF_MEASURE,
} from "../../../domain/shopping/shopping.constants";

export const productsTable = sqliteTable("products", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  functionalCategory: text("functional_category").notNull(),
  unitOfMeasure: text("unit_of_measure", { enum: UNITS_OF_MEASURE }).notNull(),
  unitPrice: real("unit_price").notNull(),
  yieldDays: real("yield_days").notNull(),
  impactLevel: text("impact_level", { enum: IMPACT_LEVELS }).notNull(),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export type ProductRow = typeof productsTable.$inferSelect;
export type NewProductRow = typeof productsTable.$inferInsert;
