import type { CascadeStatus, PriorityBlock } from "../shopping.types";
import {
  applyPriceBuffer,
  isGreaterThanOrEqual,
  isLessThan,
  subtractMoney,
  sumMoney,
} from "../utils/money.utils";
import type {
  GroupedShoppingBlocks,
  ScoredShoppingItem,
} from "./scoring.engine";

export interface BlockCostBreakdown {
  readonly baseCost: number;
  readonly projectedCost: number;
}

export interface BlocksCostProjection {
  readonly priceBufferPercent: number;
  readonly ALTA: BlockCostBreakdown;
  readonly MEDIA: BlockCostBreakdown;
  readonly BAJA: BlockCostBreakdown;
  readonly totalBaseCost: number;
  readonly totalProjectedCost: number;
}

export interface BlockCascadeAllocation {
  readonly block: PriorityBlock;
  readonly requiredCost: number;
  readonly allocatedBudget: number;
  readonly deficit: number;
  readonly remainingAfterBlock: number;
  readonly fullyCovered: boolean;
  readonly coveredItems: readonly ScoredShoppingItem[];
  readonly uncoveredItems: readonly ScoredShoppingItem[];
  readonly cutoffItem: ScoredShoppingItem | null;
}

export interface CascadeResult {
  readonly budgetCap: number;
  readonly priceBufferPercent: number;
  readonly status: CascadeStatus;
  readonly costs: BlocksCostProjection;
  readonly allocations: {
    readonly ALTA: BlockCascadeAllocation;
    readonly MEDIA: BlockCascadeAllocation;
    readonly BAJA: BlockCascadeAllocation;
  };
  readonly totalAllocated: number;
  readonly totalDeficit: number;
  readonly surplus: number;
  readonly cutoffBlock: PriorityBlock | null;
  readonly cutoffItem: ScoredShoppingItem | null;
}

const calculateBlockBreakdown = (
  items: readonly ScoredShoppingItem[],
  priceBufferPercent: number,
): BlockCostBreakdown => {
  const baseCost = sumMoney(items.map((item) => item.totalCost));
  const projectedCost = applyPriceBuffer(baseCost, priceBufferPercent);

  return {
    baseCost,
    projectedCost,
  };
};

export const calculateBlockCosts = (
  blocks: Pick<GroupedShoppingBlocks, "ALTA" | "MEDIA" | "BAJA">,
  priceBufferPercent: number,
): BlocksCostProjection => {
  const alta = calculateBlockBreakdown(blocks.ALTA, priceBufferPercent);
  const media = calculateBlockBreakdown(blocks.MEDIA, priceBufferPercent);
  const baja = calculateBlockBreakdown(blocks.BAJA, priceBufferPercent);

  const totalBaseCost = sumMoney([
    alta.baseCost,
    media.baseCost,
    baja.baseCost,
  ]);
  const totalProjectedCost = sumMoney([
    alta.projectedCost,
    media.projectedCost,
    baja.projectedCost,
  ]);

  return {
    priceBufferPercent,
    ALTA: alta,
    MEDIA: media,
    BAJA: baja,
    totalBaseCost,
    totalProjectedCost,
  };
};

const allocateBlockItems = (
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

  // Cobertura parcial o nula: recorre en orden determinista de costo-beneficio
  let remaining = availableBudget;
  const coveredItems: ScoredShoppingItem[] = [];
  const uncoveredItems: ScoredShoppingItem[] = [];
  let cutoffItem: ScoredShoppingItem | null = null;
  let cutoffReached = false;

  for (const item of items) {
    const itemProjectedCost = applyPriceBuffer(
      item.totalCost,
      priceBufferPercent,
    );

    if (!cutoffReached && isGreaterThanOrEqual(remaining, itemProjectedCost)) {
      coveredItems.push(item);
      remaining = subtractMoney(remaining, itemProjectedCost);
    } else {
      if (!cutoffReached) {
        cutoffReached = true;
        cutoffItem = item;
      }
      uncoveredItems.push(item);
    }
  }

  return {
    block,
    requiredCost,
    allocatedBudget: availableBudget,
    deficit: subtractMoney(requiredCost, availableBudget),
    remainingAfterBlock: 0,
    fullyCovered: false,
    coveredItems,
    uncoveredItems,
    cutoffItem,
  };
};

export const runBudgetCascade = (
  budgetCap: number,
  blocks: Pick<GroupedShoppingBlocks, "ALTA" | "MEDIA" | "BAJA">,
  priceBufferPercent: number = 0,
): CascadeResult => {
  const costs = calculateBlockCosts(blocks, priceBufferPercent);

  const altaAllocation = allocateBlockItems(
    "ALTA",
    blocks.ALTA,
    costs.ALTA.projectedCost,
    budgetCap,
    priceBufferPercent,
  );

  // Si hay Déficit Crítico en ALTA, MEDIA y BAJA reciben RD$ 0
  const mediaAvailable = altaAllocation.fullyCovered
    ? altaAllocation.remainingAfterBlock
    : 0;

  const mediaAllocation = allocateBlockItems(
    "MEDIA",
    blocks.MEDIA,
    costs.MEDIA.projectedCost,
    mediaAvailable,
    priceBufferPercent,
  );

  const bajaAvailable = mediaAllocation.fullyCovered
    ? mediaAllocation.remainingAfterBlock
    : 0;

  const bajaAllocation = allocateBlockItems(
    "BAJA",
    blocks.BAJA,
    costs.BAJA.projectedCost,
    bajaAvailable,
    priceBufferPercent,
  );

  let status: CascadeStatus;
  let cutoffBlock: PriorityBlock | null = null;
  let cutoffItem: ScoredShoppingItem | null = null;

  if (!altaAllocation.fullyCovered) {
    status = "DEFICIT_CRITICO";
    cutoffBlock = "ALTA";
    cutoffItem = altaAllocation.cutoffItem;
  } else if (isLessThan(budgetCap, costs.totalProjectedCost)) {
    status = "DEFICIT_OPERATIVO";
    if (!mediaAllocation.fullyCovered) {
      cutoffBlock = "MEDIA";
      cutoffItem = mediaAllocation.cutoffItem;
    } else {
      cutoffBlock = "BAJA";
      cutoffItem = bajaAllocation.cutoffItem;
    }
  } else {
    status = "SOBRANTE";
  }

  const totalAllocated = sumMoney([
    altaAllocation.allocatedBudget,
    mediaAllocation.allocatedBudget,
    bajaAllocation.allocatedBudget,
  ]);

  const totalDeficit =
    status === "SOBRANTE"
      ? 0
      : subtractMoney(costs.totalProjectedCost, budgetCap);

  const surplus =
    status === "SOBRANTE"
      ? subtractMoney(budgetCap, costs.totalProjectedCost)
      : 0;

  return {
    budgetCap,
    priceBufferPercent,
    status,
    costs,
    allocations: {
      ALTA: altaAllocation,
      MEDIA: mediaAllocation,
      BAJA: bajaAllocation,
    },
    totalAllocated,
    totalDeficit,
    surplus,
    cutoffBlock,
    cutoffItem,
  };
};