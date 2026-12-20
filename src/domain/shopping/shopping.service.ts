import dayjs from "dayjs";
import { z } from "zod";
import {
  addMoney,
  multiplyMoney,
  subtractMoney,
  sumMoney,
} from "../shared/money/money.operations";
import {
  type ValidationIssue,
  mapZodErrorToIssues,
} from "../shared/validation/validation.mapper";
import { mapBlocksToCascade } from "./cascade/cascade.mapper";
import type { CascadeResult } from "./cascade/cascade.types";
import { mapProductsToNetDemand } from "./demand/demand.mapper";
import type { DemandCalculationItem } from "./demand/demand.types";
import { mapCycleToKpis } from "./kpi/kpi.mapper";
import type {
  ShoppingCycleKpis,
  SurplusDistribution,
} from "./kpi/kpi.types";
import { suggestTemporalDecoupling } from "./optimization/decoupling.mapper";
import type {
  FunctionalSubstitutionSuggestion,
  OptimizableBlocks,
  TemporalDecouplingSuggestion,
} from "./optimization/optimization.types";
import { pruneByLowestScore } from "./optimization/prune.mapper";
import { reduceQuantitiesProportionally } from "./optimization/reduction.mapper";
import { suggestFunctionalSubstitutions } from "./optimization/substitution.mapper";
import { mapBlocksToPressureDiagnostic } from "./pressure/pressure.mapper";
import type { PressureDiagnosticResult } from "./pressure/pressure.types";
import { ShoppingCycleInputSchema } from "./schemas/cycle.schema";
import { InventoryItemSchema } from "./schemas/inventory.schema";
import { ProductSchema } from "./schemas/product.schema";
import { scoreAndGroupItems } from "./scoring/scoring.mapper";
import type {
  GroupedShoppingBlocks,
  ScoredShoppingItem,
  ScoringOptions,
} from "./scoring/scoring.types";
import type {
  InventoryItem,
  Product,
  ShoppingCycleInput,
} from "./shopping.types";

export interface PlanShoppingCycleRequest {
  readonly cycle: unknown;
  readonly products: unknown;
  readonly inventory: unknown;
  readonly substituteCatalog?: unknown;
  readonly history?: readonly SurplusDistribution[];
  readonly scoringOptions?: ScoringOptions;
  readonly applyFunctionalSubstitutions?: boolean;
}

export interface OptimizationSummary {
  readonly strategyApplied: ShoppingCycleInput["deficitStrategy"] | "none";
  readonly prunedItems: readonly ScoredShoppingItem[];
  readonly substitutionSuggestions: readonly FunctionalSubstitutionSuggestion[];
  readonly appliedSubstitutions: readonly FunctionalSubstitutionSuggestion[];
  readonly temporalDecouplingSuggestions: readonly TemporalDecouplingSuggestion[];
  readonly totalOptimizationSavings: number;
}

export interface ShoppingCyclePlan {
  readonly input: ShoppingCycleInput;
  readonly demand: readonly DemandCalculationItem[];
  readonly initialBlocks: GroupedShoppingBlocks;
  readonly initialCascade: CascadeResult;
  readonly pressureDiagnostic: PressureDiagnosticResult;
  readonly optimization: OptimizationSummary;
  readonly finalBlocks: OptimizableBlocks;
  readonly finalCascade: CascadeResult;
  readonly kpis: ShoppingCycleKpis;
}

export type PlanShoppingCycleResult =
  | { readonly ok: true; readonly data: ShoppingCyclePlan }
  | { readonly ok: false; readonly errors: readonly ValidationIssue[] };

interface ValidatedInputs {
  readonly cycle: ShoppingCycleInput;
  readonly products: readonly Product[];
  readonly inventory: readonly InventoryItem[];
  readonly substituteCatalog: readonly Product[];
}

interface DeficitOptimizationOutcome {
  readonly strategyApplied: OptimizationSummary["strategyApplied"];
  readonly blocks: OptimizableBlocks;
  readonly prunedItems: readonly ScoredShoppingItem[];
  readonly savings: number;
}

const validateRequest = (
  request: PlanShoppingCycleRequest,
):
  | { readonly ok: true; readonly data: ValidatedInputs }
  | { readonly ok: false; readonly errors: readonly ValidationIssue[] } => {
  const parsedCycle = ShoppingCycleInputSchema.safeParse(request.cycle);
  const parsedProducts = z.array(ProductSchema).safeParse(request.products);
  const parsedInventory = z
    .array(InventoryItemSchema)
    .safeParse(request.inventory);
  const parsedCatalog = z
    .array(ProductSchema)
    .optional()
    .safeParse(request.substituteCatalog);

  const errors: readonly ValidationIssue[] = [
    ...(parsedCycle.success ? [] : mapZodErrorToIssues("cycle", parsedCycle.error)),
    ...(parsedProducts.success
      ? []
      : mapZodErrorToIssues("products", parsedProducts.error)),
    ...(parsedInventory.success
      ? []
      : mapZodErrorToIssues("inventory", parsedInventory.error)),
    ...(parsedCatalog.success
      ? []
      : mapZodErrorToIssues("substituteCatalog", parsedCatalog.error)),
  ];

  if (
    errors.length > 0 ||
    !parsedCycle.success ||
    !parsedProducts.success ||
    !parsedInventory.success ||
    !parsedCatalog.success
  ) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    data: {
      cycle: parsedCycle.data,
      products: parsedProducts.data,
      inventory: parsedInventory.data,
      substituteCatalog: parsedCatalog.data ?? [],
    },
  };
};

const optimizeBlocksForDeficit = (
  blocks: OptimizableBlocks,
  cascade: CascadeResult,
  cycle: ShoppingCycleInput,
): DeficitOptimizationOutcome => {
  if (cascade.status !== "DEFICIT_OPERATIVO") {
    return {
      strategyApplied: "none",
      blocks,
      prunedItems: [],
      savings: 0,
    };
  }

  if (cycle.deficitStrategy === "poda_secuencial") {
    const pruneResult = pruneByLowestScore(
      blocks,
      cascade.totalDeficit,
      cycle.priceBufferPercent,
    );

    return {
      strategyApplied: "poda_secuencial",
      blocks: pruneResult.blocks,
      prunedItems: pruneResult.prunedItems,
      savings: pruneResult.totalSavings,
    };
  }

  const bajaPrune = pruneByLowestScore(
    { ALTA: blocks.ALTA, MEDIA: [], BAJA: blocks.BAJA },
    cascade.totalDeficit,
    cycle.priceBufferPercent,
  );
  const remainingDeficit = Math.max(
    0,
    subtractMoney(cascade.totalDeficit, bajaPrune.totalSavings),
  );
  const mediaReduction = reduceQuantitiesProportionally(
    blocks.MEDIA,
    remainingDeficit,
    cycle.priceBufferPercent,
  );

  return {
    strategyApplied: "reduccion_proporcional",
    blocks: {
      ALTA: blocks.ALTA.map((item) => ({ ...item })),
      MEDIA: mediaReduction.reducedMedia,
      BAJA: bajaPrune.blocks.BAJA,
    },
    prunedItems: bajaPrune.prunedItems,
    savings: addMoney(bajaPrune.totalSavings, mediaReduction.totalSavings),
  };
};

const applySubstitutionsToBlock = (
  items: readonly ScoredShoppingItem[],
  substitutionsByProductId: ReadonlyMap<
    string,
    FunctionalSubstitutionSuggestion
  >,
): readonly ScoredShoppingItem[] =>
  items.map((item) => {
    const suggestion = substitutionsByProductId.get(item.productId);
    if (!suggestion) {
      return { ...item };
    }

    const sub = suggestion.substituteProduct;
    return {
      ...item,
      productId: sub.id,
      productName: sub.name,
      unitPrice: sub.unitPrice,
      yieldDays: sub.yieldDays,
      totalCost: multiplyMoney(item.netQuantity, sub.unitPrice),
    };
  });

const applySubstitutionsToBlocks = (
  blocks: OptimizableBlocks,
  suggestions: readonly FunctionalSubstitutionSuggestion[],
): OptimizableBlocks => {
  const subsMap = new Map(
    suggestions.map((suggestion) => [
      suggestion.originalItem.productId,
      suggestion,
    ]),
  );

  return {
    ALTA: applySubstitutionsToBlock(blocks.ALTA, subsMap),
    MEDIA: applySubstitutionsToBlock(blocks.MEDIA, subsMap),
    BAJA: applySubstitutionsToBlock(blocks.BAJA, subsMap),
  };
};

const filterApprovedBlocks = (blocks: OptimizableBlocks): OptimizableBlocks => ({
  ALTA: blocks.ALTA.filter((item) => item.status === "aprobado"),
  MEDIA: blocks.MEDIA.filter((item) => item.status === "aprobado"),
  BAJA: blocks.BAJA.filter((item) => item.status === "aprobado"),
});

export const planShoppingCycle = (
  request: PlanShoppingCycleRequest,
): PlanShoppingCycleResult => {
  // Etapa 1: Frontera de validación Fail-Fast
  const validation = validateRequest(request);
  if (!validation.ok) {
    return validation;
  }

  const { cycle, products, inventory, substituteCatalog } = validation.data;
  const cycleStartDate = cycle.cycleStartDate ?? dayjs().toDate();

  // Etapa 2: Demanda Neta, Puntuación Costo-Beneficio y Agrupación
  const demand = mapProductsToNetDemand(
    products,
    inventory,
    cycle.horizonDays,
    cycleStartDate,
  );
  const initialBlocks = scoreAndGroupItems(demand, request.scoringOptions);
  const baseBlocks: OptimizableBlocks = {
    ALTA: initialBlocks.ALTA,
    MEDIA: initialBlocks.MEDIA,
    BAJA: initialBlocks.BAJA,
  };

  // Etapas 3 y 4: Cascada Inicial y Detección de Brechas
  const initialCascade = mapBlocksToCascade(
    cycle.budgetCap,
    baseBlocks,
    cycle.priceBufferPercent,
  );

  // Etapa 5: Diagnóstico de Presión y Pareto
  const pressureDiagnostic = mapBlocksToPressureDiagnostic(
    cycle.budgetCap,
    baseBlocks,
    cycle.priceBufferPercent,
  );

  // Etapa 6: Optimización (protegiendo Bloque ALTA)
  const deficitOptimization = optimizeBlocksForDeficit(
    baseBlocks,
    initialCascade,
    cycle,
  );

  const substitutionSuggestions = suggestFunctionalSubstitutions(
    [
      ...deficitOptimization.blocks.ALTA,
      ...deficitOptimization.blocks.MEDIA,
      ...deficitOptimization.blocks.BAJA,
    ],
    substituteCatalog,
  );

  const temporalDecouplingSuggestions = suggestTemporalDecoupling(
    deficitOptimization.blocks,
    cycle.priceBufferPercent,
  );

  const shouldApplySubstitutions =
    Boolean(request.applyFunctionalSubstitutions) &&
    substitutionSuggestions.length > 0;

  const finalBlocks = shouldApplySubstitutions
    ? applySubstitutionsToBlocks(
        deficitOptimization.blocks,
        substitutionSuggestions,
      )
    : deficitOptimization.blocks;

  const appliedSubstitutions = shouldApplySubstitutions
    ? substitutionSuggestions
    : [];

  const substitutionSavings = sumMoney(
    appliedSubstitutions.map((suggestion) => suggestion.totalSavings),
  );

  const finalCascade = mapBlocksToCascade(
    cycle.budgetCap,
    filterApprovedBlocks(finalBlocks),
    cycle.priceBufferPercent,
  );

  // Etapa 7: KPIs y Distribuidor Babilónico Acumulado
  const kpis = mapCycleToKpis({
    budgetCap: cycle.budgetCap,
    blocks: finalBlocks,
    priceBufferPercent: cycle.priceBufferPercent,
    savingsPercent: cycle.savingsPercent,
    debtPercent: cycle.debtPercent,
    history: request.history,
  });

  return {
    ok: true,
    data: {
      input: cycle,
      demand,
      initialBlocks,
      initialCascade,
      pressureDiagnostic,
      optimization: {
        strategyApplied: deficitOptimization.strategyApplied,
        prunedItems: deficitOptimization.prunedItems,
        substitutionSuggestions,
        appliedSubstitutions,
        temporalDecouplingSuggestions,
        totalOptimizationSavings: addMoney(
          deficitOptimization.savings,
          substitutionSavings,
        ),
      },
      finalBlocks,
      finalCascade,
      kpis,
    },
  };
};