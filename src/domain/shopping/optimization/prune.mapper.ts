import { isGreaterThanOrEqual } from "../../shared/money/money.comparisons";
import { addMoney } from "../../shared/money/money.operations";
import { applyPriceBuffer } from "../../shared/money/money.percentages";
import type { ScoredShoppingItem } from "../scoring/scoring.types";
import type { OptimizableBlocks, PruneResult } from "./optimization.types";

interface BlockPruneState {
  readonly items: readonly ScoredShoppingItem[];
  readonly prunedItems: readonly ScoredShoppingItem[];
  readonly accumulatedSavings: number;
}

const pruneBlockFromLowestScore = (
  items: readonly ScoredShoppingItem[],
  targetSavings: number,
  initialSavings: number,
  priceBufferPercent: number,
): BlockPruneState => {
  const reversedState = [...items].reverse().reduce<BlockPruneState>(
    (state, item) => {
      const shouldPrune =
        item.status === "aprobado" &&
        !isGreaterThanOrEqual(state.accumulatedSavings, targetSavings);

      if (!shouldPrune) {
        return {
          ...state,
          items: [...state.items, { ...item }],
        };
      }

      const itemProjectedCost = applyPriceBuffer(
        item.totalCost,
        priceBufferPercent,
      );
      const prunedItem: ScoredShoppingItem = { ...item, status: "podado" };

      return {
        items: [...state.items, prunedItem],
        prunedItems: [...state.prunedItems, prunedItem],
        accumulatedSavings: addMoney(
          state.accumulatedSavings,
          itemProjectedCost,
        ),
      };
    },
    {
      items: [],
      prunedItems: [],
      accumulatedSavings: initialSavings,
    },
  );

  return {
    ...reversedState,
    items: [...reversedState.items].reverse(),
  };
};

export const pruneByLowestScore = (
  blocks: OptimizableBlocks,
  targetSavings: number,
  priceBufferPercent: number = 0,
): PruneResult => {
  const intactAlta = blocks.ALTA.map((item) => ({ ...item }));

  if (targetSavings <= 0) {
    return {
      blocks: {
        ALTA: intactAlta,
        MEDIA: blocks.MEDIA.map((item) => ({ ...item })),
        BAJA: blocks.BAJA.map((item) => ({ ...item })),
      },
      prunedItems: [],
      totalSavings: 0,
      targetMet: true,
    };
  }

  const bajaState = pruneBlockFromLowestScore(
    blocks.BAJA,
    targetSavings,
    0,
    priceBufferPercent,
  );

  const mediaState = pruneBlockFromLowestScore(
    blocks.MEDIA,
    targetSavings,
    bajaState.accumulatedSavings,
    priceBufferPercent,
  );

  return {
    blocks: {
      ALTA: intactAlta,
      MEDIA: mediaState.items,
      BAJA: bajaState.items,
    },
    prunedItems: [...bajaState.prunedItems, ...mediaState.prunedItems],
    totalSavings: mediaState.accumulatedSavings,
    targetMet: isGreaterThanOrEqual(
      mediaState.accumulatedSavings,
      targetSavings,
    ),
  };
};