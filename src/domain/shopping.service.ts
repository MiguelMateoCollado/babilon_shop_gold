import dayjs from "dayjs";
import { z } from "zod";
import {
  type CascadeResult,
  runBudgetCascade,
} from "./engines/cascade.engine";
import {
  type DemandCalculationItem,
  calculateNetDemand,
} from "./engines/demand.engine";
import {
  type ShoppingCycleKpis,
  type SurplusDistribution,
  calculateCycleKpis,
} from "./engines/kpi.engine";
import {
  type FunctionalSubstitutionSuggestion,
  type TemporalDecouplingSuggestion,
  pruneByLowestScore,
  reduceQuantitiesProportionally,
  suggestFunctionalSubstitutions,
  suggestTemporalDecoupling,
} from "./engines/optimization.engine";
import {
  type PressureDiagnosticResult,
  diagnoseBudgetPressure,
} from "./engines/pressure.engine";
import {
  type GroupedShoppingBlocks,
  type ScoredShoppingItem,
  type ScoringOptions,
  scoreAndGroupItems,
} from "./engines/scoring.engine";
import {
  InventoryItemSchema,
  ProductSchema,
  ShoppingCycleInputSchema,
} from "./schemas/shopping.schemas";
import type {
  InventoryItem,
  Product,
  ShoppingCycleInput,
} from "./shopping.types";
import { multiplyMoney } from "./utils/money.utils";

export interface ValidationIssue {
  readonly path: string;
  readonly message: string;
}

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
  readonly finalBlocks: Pick<GroupedShoppingBlocks, "ALTA" | "MEDIA" | "BAJA">;
  readonly finalCascade: CascadeResult;
  readonly kpis: ShoppingCycleKpis;
}

export type PlanShoppingCycleResult =
  | { readonly ok: true; readonly data: ShoppingCyclePlan }
  | { readonly ok: false; readonly errors: readonly ValidationIssue[] };

const formatZodIssues = (
  prefix: string,
  error: z.ZodError,
): ValidationIssue[] =>
  error.issues.map((issue) => ({
    path: [prefix, ...issue.path.map(String)].join("."),
    message: issue.message,
  }));

const applySubstitutionsToBlock = (
  items: readonly ScoredShoppingItem[],
  substitutionsByProductId: ReadonlyMap<
    string,
    FunctionalSubstitutionSuggestion
  >,
): ScoredShoppingItem[] =>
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

export const planShoppingCycle = (
  request: PlanShoppingCycleRequest,
): PlanShoppingCycleResult => {
  // Etapa 1: Frontera de validación Fail-Fast (RF-01, RNF-03)
  const parsedCycle = ShoppingCycleInputSchema.safeParse(request.cycle);
  const parsedProducts = z.array(ProductSchema).safeParse(request.products);
  const parsedInventory = z
    .array(InventoryItemSchema)
    .safeParse(request.inventory);
  const parsedCatalog = z
    .array(ProductSchema)
    .optional()
    .safeParse(request.substituteCatalog);

  const errors: ValidationIssue[] = [];
  if (!parsedCycle.success) {
    errors.push(...formatZodIssues("cycle", parsedCycle.error));
  }
  if (!parsedProducts.success) {
    errors.push(...formatZodIssues("products", parsedProducts.error));
  }
  if (!parsedInventory.success) {
    errors.push(...formatZodIssues("inventory", parsedInventory.error));
  }
  if (!parsedCatalog.success) {
    errors.push(...formatZodIssues("substituteCatalog", parsedCatalog.error));
  }

  if (
    errors.length > 0 ||
    !parsedCycle.success ||
    !parsedProducts.success ||
    !parsedInventory.success ||
    !parsedCatalog.success
  ) {
    return { ok: false, errors };
  }

  const cycle: ShoppingCycleInput = parsedCycle.data;
  const products: readonly Product[] = parsedProducts.data;
  const inventory: readonly InventoryItem[] = parsedInventory.data;
  const substituteCatalog: readonly Product[] = parsedCatalog.data ?? [];
  const cycleStartDate = cycle.cycleStartDate ?? dayjs().toDate();

  // Etapa 2: Demanda Neta, Puntuación Costo-Beneficio y Agrupación (RF-02, RF-03, RF-04)
  const demand = calculateNetDemand(
    products,
    inventory,
    cycle.horizonDays,
    cycleStartDate,
  );
  const initialBlocks = scoreAndGroupItems(demand, request.scoringOptions);

  // Etapas 3 y 4: Cascada Inicial y Detección de Brechas (RF-05, RF-06)
  const initialCascade = runBudgetCascade(
    cycle.budgetCap,
    initialBlocks,
    cycle.priceBufferPercent,
  );

  // Etapa 5: Diagnóstico de Presión y Pareto (RF-07)
  const pressureDiagnostic = diagnoseBudgetPressure(
    cycle.budgetCap,
    initialBlocks,
    cycle.priceBufferPercent,
  );

  // Etapa 6: Motor de Optimización (protegiendo Bloque ALTA) (RF-08)
  let optimizedBlocks: Pick<GroupedShoppingBlocks, "ALTA" | "MEDIA" | "BAJA"> =
    {
      ALTA: initialBlocks.ALTA.map((item) => ({ ...item })),
      MEDIA: initialBlocks.MEDIA.map((item) => ({ ...item })),
      BAJA: initialBlocks.BAJA.map((item) => ({ ...item })),
    };

  let strategyApplied: OptimizationSummary["strategyApplied"] = "none";
  let prunedItems: readonly ScoredShoppingItem[] = [];
  let totalOptimizationSavings = 0;

  if (initialCascade.status === "DEFICIT_OPERATIVO") {
    strategyApplied = cycle.deficitStrategy;

    if (cycle.deficitStrategy === "poda_secuencial") {
      const pruneResult = pruneByLowestScore(
        optimizedBlocks,
        initialCascade.totalDeficit,
        cycle.priceBufferPercent,
      );
      optimizedBlocks = pruneResult.blocks;
      prunedItems = pruneResult.prunedItems;
      totalOptimizationSavings = pruneResult.totalSavings;
    } else {
      // Primero poda BAJA si existe, luego reduce proporcionalmente MEDIA
      const bajaPrune = pruneByLowestScore(
        { ALTA: optimizedBlocks.ALTA, MEDIA: [], BAJA: optimizedBlocks.BAJA },
        initialCascade.totalDeficit,
        cycle.priceBufferPercent,
      );
      const remainingDeficit = Math.max(
        0,
        initialCascade.totalDeficit - bajaPrune.totalSavings,
      );
      const mediaReduction = reduceQuantitiesProportionally(
        optimizedBlocks.MEDIA,
        remainingDeficit,
        cycle.priceBufferPercent,
      );

      optimizedBlocks = {
        ALTA: optimizedBlocks.ALTA,
        MEDIA: mediaReduction.reducedMedia,
        BAJA: bajaPrune.blocks.BAJA,
      };
      prunedItems = bajaPrune.prunedItems;
      totalOptimizationSavings =
        bajaPrune.totalSavings + mediaReduction.totalSavings;
    }
  }

  // Sugerencias de sustitución funcional y desacople temporal
  const allApprovedForSubstitution = [
    ...optimizedBlocks.ALTA,
    ...optimizedBlocks.MEDIA,
    ...optimizedBlocks.BAJA,
  ];
  const substitutionSuggestions = suggestFunctionalSubstitutions(
    allApprovedForSubstitution,
    substituteCatalog,
  );
  const temporalDecouplingSuggestions = suggestTemporalDecoupling(
    optimizedBlocks,
    cycle.priceBufferPercent,
  );

  let appliedSubstitutions: readonly FunctionalSubstitutionSuggestion[] = [];
  if (
    request.applyFunctionalSubstitutions &&
    substitutionSuggestions.length > 0
  ) {
    const subsMap = new Map(
      substitutionSuggestions.map((s) => [s.originalItem.productId, s]),
    );
    optimizedBlocks = {
      ALTA: applySubstitutionsToBlock(optimizedBlocks.ALTA, subsMap),
      MEDIA: applySubstitutionsToBlock(optimizedBlocks.MEDIA, subsMap),
      BAJA: applySubstitutionsToBlock(optimizedBlocks.BAJA, subsMap),
    };
    appliedSubstitutions = substitutionSuggestions;
    totalOptimizationSavings += substitutionSuggestions.reduce(
      (acc, s) => acc + s.totalSavings,
      0,
    );
  }

  // Recálculo de cascada sobre los ítems aprobados tras la optimización
  const activeFinalBlocks = {
    ALTA: optimizedBlocks.ALTA.filter((item) => item.status === "aprobado"),
    MEDIA: optimizedBlocks.MEDIA.filter((item) => item.status === "aprobado"),
    BAJA: optimizedBlocks.BAJA.filter((item) => item.status === "aprobado"),
  };

  const finalCascade = runBudgetCascade(
    cycle.budgetCap,
    activeFinalBlocks,
    cycle.priceBufferPercent,
  );

  // Etapa 7: KPIs y Distribuidor Babilónico Acumulado (RF-09)
  const kpis = calculateCycleKpis({
    budgetCap: cycle.budgetCap,
    blocks: optimizedBlocks,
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
        strategyApplied,
        prunedItems,
        substitutionSuggestions,
        appliedSubstitutions,
        temporalDecouplingSuggestions,
        totalOptimizationSavings,
      },
      finalBlocks: optimizedBlocks,
      finalCascade,
      kpis,
    },
  };
};