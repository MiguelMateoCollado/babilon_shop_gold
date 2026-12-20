import { sumMoney } from "../../shared/money/money.operations";
import { applyPriceBuffer } from "../../shared/money/money.percentages";
import type {
  GroupedShoppingBlocks,
  ScoredShoppingItem,
} from "../scoring/scoring.types";
import type {
  BlockCostBreakdown,
  BlocksCostProjection,
} from "./cascade.types";

const mapBlockToCostBreakdown = (
  items: readonly ScoredShoppingItem[],
  priceBufferPercent: number,
): BlockCostBreakdown => {
  const baseCost = sumMoney(items.map((item) => item.totalCost));
  return {
    baseCost,
    projectedCost: applyPriceBuffer(baseCost, priceBufferPercent),
  };
};

export const mapBlocksToCostProjection = (
  blocks: Pick<GroupedShoppingBlocks, "ALTA" | "MEDIA" | "BAJA">,
  priceBufferPercent: number,
): BlocksCostProjection => {
  const ALTA = mapBlockToCostBreakdown(blocks.ALTA, priceBufferPercent);
  const MEDIA = mapBlockToCostBreakdown(blocks.MEDIA, priceBufferPercent);
  const BAJA = mapBlockToCostBreakdown(blocks.BAJA, priceBufferPercent);

  return {
    priceBufferPercent,
    ALTA,
    MEDIA,
    BAJA,
    totalBaseCost: sumMoney([ALTA.baseCost, MEDIA.baseCost, BAJA.baseCost]),
    totalProjectedCost: sumMoney([
      ALTA.projectedCost,
      MEDIA.projectedCost,
      BAJA.projectedCost,
    ]),
  };
};