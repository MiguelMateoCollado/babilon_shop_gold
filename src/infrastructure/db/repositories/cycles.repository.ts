import { asc, desc, eq } from "drizzle-orm";
import type { LibSQLDatabase } from "drizzle-orm/libsql";

import {
  mapCycleRowToDomain,
  mapCycleRowToSurplusDistribution,
  mapPlanToCycleInsertPayload,
} from "../mappers/cycle.db-mapper";
import { cycleItemsTable } from "../schema/cycle-items.table";
import { cyclesTable } from "../schema/cycles.table";
import type { CyclesRepository } from "./types/repositories-types";
export const createCyclesRepository = (
  db: LibSQLDatabase,
): CyclesRepository => ({
  createFromPlan: async (plan, generateId) => {
    const { cycle, items } = mapPlanToCycleInsertPayload(plan, generateId);

    return db.transaction(async (tx) => {
      const [insertedCycle] = await tx
        .insert(cyclesTable)
        .values(cycle)
        .returning();

      if (!insertedCycle) {
        throw new Error(`No se pudo persistir el ciclo ${cycle.id}`);
      }

      const insertedItems =
        items.length > 0
          ? await tx
              .insert(cycleItemsTable)
              .values([...items])
              .returning()
          : [];

      return mapCycleRowToDomain(insertedCycle, insertedItems);
    });
  },

  findAll: async () => {
    const rows = await db
      .select()
      .from(cyclesTable)
      .orderBy(desc(cyclesTable.createdAt));
    return rows.map((row) => mapCycleRowToDomain(row));
  },

  findByIdWithItems: async (id) => {
    const [cycleRow] = await db
      .select()
      .from(cyclesTable)
      .where(eq(cyclesTable.id, id))
      .limit(1);

    if (!cycleRow) {
      return null;
    }

    const itemRows = await db
      .select()
      .from(cycleItemsTable)
      .where(eq(cycleItemsTable.cycleId, id));

    return mapCycleRowToDomain(cycleRow, itemRows);
  },

  getSurplusHistory: async () => {
    const rows = await db
      .select({
        surplus: cyclesTable.surplus,
        savingsPercent: cyclesTable.savingsPercent,
        debtPercent: cyclesTable.debtPercent,
        savingsAmount: cyclesTable.savingsAmount,
        debtAmount: cyclesTable.debtAmount,
      })
      .from(cyclesTable)
      .orderBy(asc(cyclesTable.createdAt));

    return rows.map(mapCycleRowToSurplusDistribution);
  },
});
