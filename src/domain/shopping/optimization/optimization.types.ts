import type {
  GroupedShoppingBlocks,
  ScoredShoppingItem,
} from "../scoring/scoring.types";
import type { PriorityBlock, Product } from "../shopping.types";

export type OptimizableBlocks = Pick<
  GroupedShoppingBlocks,
  "ALTA" | "MEDIA" | "BAJA"
>;

export interface PruneResult {
  readonly blocks: OptimizableBlocks;
  readonly prunedItems: readonly ScoredShoppingItem[];
  readonly totalSavings: number;
  readonly targetMet: boolean;
}

export interface ProportionalReductionResult {
  readonly reducedMedia: readonly ScoredShoppingItem[];
  readonly totalSavings: number;
  readonly targetMet: boolean;
}

export interface FunctionalSubstitutionSuggestion {
  readonly originalItem: ScoredShoppingItem;
  readonly substituteProduct: Product;
  readonly savingsPerUnit: number;
  readonly totalSavings: number;
}

export interface TemporalDecouplingSuggestion {
  readonly item: ScoredShoppingItem;
  readonly block: PriorityBlock;
  readonly coveragePercent: number;
  readonly potentialSavings: number;
}

export interface ScaleOffer {
  readonly productId: string;
  readonly bulkUnitPrice: number;
  readonly bulkQuantity: number;
  readonly bulkYieldDays: number;
  readonly daysUntilExpiration?: number;
}

export interface ScaleOpportunityEvaluation {
  readonly productId: string;
  readonly approved: boolean;
  readonly reason: string;
  readonly additionalCost: number;
  readonly unitSavings: number;
}