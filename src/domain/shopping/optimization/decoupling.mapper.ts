import { applyPriceBuffer } from "../../shared/money/money.percentages";
import type { ScoredShoppingItem } from "../scoring/scoring.types";
import type { PriorityBlock } from "../shopping.types";
import { OPTIMIZATION_THRESHOLDS } from "./optimization.constants";
import type {
  OptimizableBlocks,
  TemporalDecouplingSuggestion,
} from "./optimization.types";

const mapBlockToDecouplingSuggestions = (
  block: PriorityBlock,
  items: readonly ScoredShoppingItem[],
  priceBufferPercent: number,
): readonly TemporalDecouplingSuggestion[] =>
  items
    .filter(
      (item) =>
        item.status === "aprobado" &&
        item.coveragePercent >=
          OPTIMIZATION_THRESHOLDS.TEMPORAL_DECOUPLING_MIN_COVERAGE_PERCENT,
    )
    .map((item) => ({
      item,
      block,
      coveragePercent: item.coveragePercent,
      potentialSavings: applyPriceBuffer(item.totalCost, priceBufferPercent),
    }));

export const suggestTemporalDecoupling = (
  blocks: OptimizableBlocks,
  priceBufferPercent: number = 0,
): readonly TemporalDecouplingSuggestion[] => [
  ...mapBlockToDecouplingSuggestions("ALTA", blocks.ALTA, priceBufferPercent),
  ...mapBlockToDecouplingSuggestions("MEDIA", blocks.MEDIA, priceBufferPercent),
  ...mapBlockToDecouplingSuggestions("BAJA", blocks.BAJA, priceBufferPercent),
];