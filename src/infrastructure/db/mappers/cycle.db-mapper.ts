import type { SurplusDistribution } from "../../../domain/shopping/kpi/kpi.types";
import type { ScoredShoppingItem } from "../../../domain/shopping/scoring/scoring.types";
import type { ShoppingCyclePlan } from "../../../domain/shopping/shopping.service";
import type {
  CycleItemRow,
  NewCycleItemRow,
} from "../schema/cycle-items.table";
import type { CycleRow, NewCycleRow } from "../schema/cycles.table";
import type {
  CycleInsertPayload,
  PersistedCycleItem,
  PersistedShoppingCycle,
} from "./types/cycle.db-types";

const mapScoredItemToCycleItemInsert = (
  cycleId: string,
  {
    yieldDays: _yieldDays,
    dailyCost: _dailyCost,
    coveragePercent: _coveragePercent,
    ...item
  }: ScoredShoppingItem,
  generateId: () => string,
): NewCycleItemRow => ({
  id: generateId(),
  cycleId,
  ...item,
});

export const mapPlanToCycleInsertPayload = (
  plan: ShoppingCyclePlan,
  generateId: () => string = () => Bun.randomUUIDv7(),
): CycleInsertPayload => {
  const cycleId = generateId();
  const {
    surplusDistribution: { surplus, savingsAmount, debtAmount },
    vitalCoveragePercent,
    vitalPressurePercent,
    cartQualityScore,
  } = plan.kpis;

  const cycle: NewCycleRow = {
    id: cycleId,
    ...plan.input,
    cycleStartDate: plan.input.cycleStartDate ?? new Date(),
    finalStatus: plan.finalCascade.status,
    totalAllocated: plan.finalCascade.totalAllocated,
    surplus,
    savingsAmount,
    debtAmount,
    vitalCoveragePercent,
    vitalPressurePercent,
    cartQualityScore,
  };

  const allItems: readonly ScoredShoppingItem[] = [
    ...plan.finalBlocks.ALTA,
    ...plan.finalBlocks.MEDIA,
    ...plan.finalBlocks.BAJA,
  ];

  const items = allItems.map((item) =>
    mapScoredItemToCycleItemInsert(cycleId, item, generateId),
  );

  return { cycle, items };
};

export const mapCycleItemRowToDomain = (
  row: CycleItemRow,
): PersistedCycleItem => ({ ...row });

export const mapCycleRowToDomain = (
  row: CycleRow,
  itemRows?: readonly CycleItemRow[],
): PersistedShoppingCycle => ({
  ...row,
  ...(itemRows ? { items: itemRows.map(mapCycleItemRowToDomain) } : {}),
});

export const mapCycleRowToSurplusDistribution = ({
  surplus,
  savingsPercent,
  debtPercent,
  savingsAmount,
  debtAmount,
}: Pick<
  CycleRow,
  "surplus" | "savingsPercent" | "debtPercent" | "savingsAmount" | "debtAmount"
>): SurplusDistribution => ({
  surplus,
  savingsPercent,
  debtPercent,
  savingsAmount,
  debtAmount,
});
