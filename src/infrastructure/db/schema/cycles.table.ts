import { integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";
import {
  CASCADE_STATUSES,
  DEFICIT_STRATEGIES,
} from "../../../domain/shopping/shopping.constants";

export const cyclesTable = sqliteTable("shopping_cycles", {
  id: text("id").primaryKey(),
  cycleStartDate: integer("cycle_start_date", { mode: "timestamp" }).notNull(),
  budgetCap: real("budget_cap").notNull(),
  horizonDays: integer("horizon_days").notNull(),
  priceBufferPercent: real("price_buffer_percent").notNull(),
  savingsPercent: real("savings_percent").notNull(),
  debtPercent: real("debt_percent").notNull(),
  deficitStrategy: text("deficit_strategy", {
    enum: DEFICIT_STRATEGIES,
  }).notNull(),
  finalStatus: text("final_status", { enum: CASCADE_STATUSES }).notNull(),
  totalAllocated: real("total_allocated").notNull(),
  surplus: real("surplus").notNull(),
  savingsAmount: real("savings_amount").notNull(),
  debtAmount: real("debt_amount").notNull(),
  vitalCoveragePercent: real("vital_coverage_percent").notNull(),
  vitalPressurePercent: real("vital_pressure_percent").notNull(),
  cartQualityScore: real("cart_quality_score").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export type CycleRow = typeof cyclesTable.$inferSelect;
export type NewCycleRow = typeof cyclesTable.$inferInsert;
