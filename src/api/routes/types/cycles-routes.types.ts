import type {
  AccumulatedBabylonianImpact,
  SurplusDistribution,
} from "../../../domain/shopping/kpi/kpi.types";
import type { ScoringOptions } from "../../../domain/shopping/scoring/scoring.types";
import type { ShoppingCyclePlan } from "../../../domain/shopping/shopping.service";
import type { PersistedShoppingCycle } from "../../../infrastructure/db/mappers/types/cycle.db-types";

export interface CycleExecutionBody {
  readonly cycle?: unknown;
  readonly substituteCatalog?: unknown;
  readonly scoringOptions?: ScoringOptions;
  readonly applyFunctionalSubstitutions?: boolean;
}

export interface CreateCycleResponse {
  readonly cycle: PersistedShoppingCycle;
  readonly plan: ShoppingCyclePlan;
}

export interface CyclesImpactResponse extends AccumulatedBabylonianImpact {
  readonly history: readonly SurplusDistribution[];
}
