import { and, desc, eq, inArray } from "drizzle-orm";
import type { LibSQLDatabase } from "drizzle-orm/libsql";

import {
  mapCycleRowToDomain,
  mapCycleRowToSurplusDistribution,
  mapPlanToCycleInsertPayload,mapCycleItemRowToDomain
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
          ? await tx.insert(cycleItemsTable).values([...items]).returning()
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

  findLatestActiveChecklist: async () => {
    const [latestCycle] = await db
      .select()
      .from(cyclesTable)
      .orderBy(desc(cyclesTable.createdAt))
      .limit(1);

    if (!latestCycle) {
      return null;
    }

    const activeRows = await db
      .select()
      .from(cycleItemsTable)
      .where(
        and(
          eq(cycleItemsTable.cycleId, latestCycle.id),
          inArray(cycleItemsTable.status, ["aprobado", "sustituido"]),
        ),
      );

    return {
      cycleId: latestCycle.id,
      cycleStartDate: latestCycle.cycleStartDate,
      budgetCap: latestCycle.budgetCap,
      totalAllocated: latestCycle.totalAllocated,
      items: activeRows.map(mapCycleItemRowToDomain),
    };
  },

  updateItemPurchaseState: async (cycleId, itemId, isPurchased, now = new Date()) => {
    const [updated] = await db
      .update(cycleItemsTable)
      .set({
        isPurchased,
        purchasedAt: isPurchased ? now : null,
      })
      .where(
        and(
          eq(cycleItemsTable.cycleId, cycleId),
          eq(cycleItemsTable.id, itemId),
        ),
      )
      .returning({
        id: cycleItemsTable.id,
        isPurchased: cycleItemsTable.isPurchased,
        purchasedAt: cycleItemsTable.purchasedAt,
      });

    if (!updated) {
      return null;
    }

    return {
      itemId: updated.id,
      isPurchased: updated.isPurchased,
      purchasedAt: updated.purchasedAt ?? null,
    };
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
      .orderBy(desc(cyclesTable.createdAt));

    return [...rows].reverse().map(mapCycleRowToSurplusDistribution);
  },
});