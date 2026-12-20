import {
  isGreaterThanOrEqual,
  isLessThan,
} from "../../shared/money/money.comparisons";
import { subtractMoney, sumMoney } from "../../shared/money/money.operations";
import { applyPriceBuffer } from "../../shared/money/money.percentages";
import type {
  GroupedShoppingBlocks,
  ScoredShoppingItem,
} from "../scoring/scoring.types";
import type { CascadeStatus, PriorityBlock } from "../shopping.types";
import { mapBlocksToCostProjection } from "./cascade-costs.mapper";
import type { BlockCascadeAllocation, CascadeResult } from "./cascade.types";

interface PartialAllocationState {
  readonly remaining: number;
  readonly coveredItems: readonly ScoredShoppingItem[];
  readonly uncoveredItems: readonly ScoredShoppingItem[];
  readonly cutoffItem: ScoredShoppingItem | null;
}

const resolvePartialAllocation = (
  items: readonly ScoredShoppingItem[],
  availableBudget: number,
  priceBufferPercent: number,
): PartialAllocationState =>
  items.reduce<PartialAllocationState>(
    (state, item) => {
      const itemProjectedCost = applyPriceBuffer(
        item.totalCost,
        priceBufferPercent,
      );
      const canCover =
        state.cutoffItem === null &&
        isGreaterThanOrEqual(state.remaining, itemProjectedCost);

      if (canCover) {
        return {
          ...state,
          remaining: subtractMoney(state.remaining, itemProjectedCost),
          coveredItems: [...state.coveredItems, item],
        };
      }

      return {
        ...state,
        uncoveredItems: [...state.uncoveredItems, item],
        cutoffItem: state.cutoffItem ?? item,
      };
    },
    {
      remaining: availableBudget,
      coveredItems: [],
      uncoveredItems: [],
      cutoffItem: null,
    },
  );

const allocateBlock = (
  block: PriorityBlock,
  items: readonly ScoredShoppingItem[],
  requiredCost: number,
  availableBudget: number,
  priceBufferPercent: number,
): BlockCascadeAllocation => {
  if (requiredCost === 0) {
    return {
      block,
      requiredCost: 0,
      allocatedBudget: 0,
      deficit: 0,
      remainingAfterBlock: availableBudget,
      fullyCovered: true,
      coveredItems: [],
      uncoveredItems: [],
      cutoffItem: null,
    };
  }

  if (isGreaterThanOrEqual(availableBudget, requiredCost)) {
    return {
      block,
      requiredCost,
      allocatedBudget: requiredCost,
      deficit: 0,
      remainingAfterBlock: subtractMoney(availableBudget, requiredCost),
      fullyCovered: true,
      coveredItems: [...items],
      uncoveredItems: [],
      cutoffItem: null,
    };
  }

  const partial = resolvePartialAllocation(
    items,
    availableBudget,
    priceBufferPercent,
  );

  return {
    block,
    requiredCost,
    allocatedBudget: availableBudget,
    deficit: subtractMoney(requiredCost, availableBudget),
    remainingAfterBlock: 0,
    fullyCovered: false,
    coveredItems: partial.coveredItems,
    uncoveredItems: partial.uncoveredItems,
    cutoffItem: partial.cutoffItem,
  };
};

const resolveCascadeStatus = (
  budgetCap: number,
  totalProjectedCost: number,
  alta: BlockCascadeAllocation,
  media: BlockCascadeAllocation,
  baja: BlockCascadeAllocation,
): {
  readonly status: CascadeStatus;
  readonly cutoffBlock: PriorityBlock | null;
  readonly cutoffItem: ScoredShoppingItem | null;
} => {
  if (!alta.fullyCovered) {
    return {
      status: "DEFICIT_CRITICO",
      cutoffBlock: "ALTA",
      cutoffItem: alta.cutoffItem,
    };
  }

  if (isLessThan(budgetCap, totalProjectedCost)) {
    return !media.fullyCovered
      ? {
          status: "DEFICIT_OPERATIVO",
          cutoffBlock: "MEDIA",
          cutoffItem: media.cutoffItem,
        }
      : {
          status: "DEFICIT_OPERATIVO",
          cutoffBlock: "BAJA",
          cutoffItem: baja.cutoffItem,
        };
  }

  return {
    status: "SOBRANTE",
    cutoffBlock: null,
    cutoffItem: null,
  };
};

export const mapBlocksToCascade = (
  budgetCap: number,
  blocks: Pick<GroupedShoppingBlocks, "ALTA" | "MEDIA" | "BAJA">,
  priceBufferPercent: number = 0,
): CascadeResult => {
  const costs = mapBlocksToCostProjection(blocks, priceBufferPercent);

  const alta = allocateBlock(
    "ALTA",
    blocks.ALTA,
    costs.ALTA.projectedCost,
    budgetCap,
    priceBufferPercent,
  );

  const media = allocateBlock(
    "MEDIA",
    blocks.MEDIA,
    costs.MEDIA.projectedCost,
    alta.fullyCovered ? alta.remainingAfterBlock : 0,
    priceBufferPercent,
  );

  const baja = allocateBlock(
    "BAJA",
    blocks.BAJA,
    costs.BAJA.projectedCost,
    media.fullyCovered ? media.remainingAfterBlock : 0,
    priceBufferPercent,
  );

  const { status, cutoffBlock, cutoffItem } = resolveCascadeStatus(
    budgetCap,
    costs.totalProjectedCost,
    alta,
    media,
    baja,
  );

  return {
    budgetCap,
    priceBufferPercent,
    status,
    costs,
    allocations: { ALTA: alta, MEDIA: media, BAJA: baja },
    totalAllocated: sumMoney([
      alta.allocatedBudget,
      media.allocatedBudget,
      baja.allocatedBudget,
    ]),
    totalDeficit:
      status === "SOBRANTE"
        ? 0
        : subtractMoney(costs.totalProjectedCost, budgetCap),
    surplus:
      status === "SOBRANTE"
        ? subtractMoney(budgetCap, costs.totalProjectedCost)
        : 0,
    cutoffBlock,
    cutoffItem,
  };
};