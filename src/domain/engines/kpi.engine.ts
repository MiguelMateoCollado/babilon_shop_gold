import Decimal from "decimal.js";
import {
  addMoney,
  applyPercentage,
  applyPriceBuffer,
  calculatePercentageOf,
  isLessThan,
  subtractMoney,
  sumMoney,
} from "../utils/money.utils";
import type {
  GroupedShoppingBlocks,
  ScoredShoppingItem,
} from "./scoring.engine";

export interface SurplusDistribution {
  readonly surplus: number;
  readonly savingsPercent: number;
  readonly debtPercent: number;
  readonly savingsAmount: number;
  readonly debtAmount: number;
}

export interface AccumulatedBabylonianImpact {
  readonly totalCycles: number;
  readonly accumulatedSavings: number;
  readonly accumulatedDebt: number;
  readonly totalAccumulatedSurplus: number;
}

export interface ShoppingCycleKpis {
  readonly surplusRatePercent: number;
  readonly vitalCoveragePercent: number;
  readonly isDeficientPurchase: boolean;
  readonly cartQualityScore: number;
  readonly vitalPressurePercent: number;
  readonly surplusDistribution: SurplusDistribution;
  readonly accumulatedImpact: AccumulatedBabylonianImpact;
}

export interface KpiCalculationInput {
  readonly budgetCap: number;
  readonly blocks: Pick<GroupedShoppingBlocks, "ALTA" | "MEDIA" | "BAJA">;
  readonly priceBufferPercent: number;
  readonly savingsPercent: number;
  readonly debtPercent: number;
  readonly history?: readonly SurplusDistribution[];
}

const getApprovedItems = (
  items: readonly ScoredShoppingItem[],
): ScoredShoppingItem[] => items.filter((item) => item.status === "aprobado");

/**
 * Reparte el sobrante entre Ahorro (10%) y Deuda (20%) según los porcentajes configurados.
 * Garantiza exactitud al centavo sin pérdida por redondeo (savingsAmount + debtAmount === surplus).
 */
export const distributeSurplus = (
  surplus: number,
  savingsPercent: number,
  debtPercent: number,
): SurplusDistribution => {
  if (surplus <= 0) {
    return {
      surplus: 0,
      savingsPercent,
      debtPercent,
      savingsAmount: 0,
      debtAmount: 0,
    };
  }

  const savingsAmount = applyPercentage(surplus, savingsPercent);
  // Se calcula deuda como remanente exacto para evitar descuadres de 1 centavo
  const debtAmount = subtractMoney(surplus, savingsAmount);

  return {
    surplus,
    savingsPercent,
    debtPercent,
    savingsAmount,
    debtAmount,
  };
};

/**
 * Calcula el 5to KPI: Acelerador Babilónico Acumulado sumando ciclos históricos + ciclo actual.
 */
export const calculateAccumulatedImpact = (
  history: readonly SurplusDistribution[],
  currentDistribution: SurplusDistribution,
): AccumulatedBabylonianImpact => {
  const allDistributions = [...history, currentDistribution];

  const accumulatedSavings = sumMoney(
    allDistributions.map((entry) => entry.savingsAmount),
  );
  const accumulatedDebt = sumMoney(
    allDistributions.map((entry) => entry.debtAmount),
  );
  const totalAccumulatedSurplus = addMoney(accumulatedSavings, accumulatedDebt);

  return {
    totalCycles: allDistributions.length,
    accumulatedSavings,
    accumulatedDebt,
    totalAccumulatedSurplus,
  };
};

/**
 * Promedio ponderado de Costo-Beneficio del carrito aprobado según el peso monetario de cada ítem.
 */
export const calculateCartQualityScore = (
  approvedItems: readonly ScoredShoppingItem[],
): number => {
  const totalCost = sumMoney(approvedItems.map((item) => item.totalCost));
  if (totalCost <= 0) {
    return 0;
  }

  const weightedSum = approvedItems.reduce((acc, item) => {
    const itemWeight = new Decimal(item.totalCost).times(item.costBenefitScore);
    return acc.plus(itemWeight);
  }, new Decimal(0));

  return weightedSum
    .dividedBy(totalCost)
    .toDecimalPlaces(2, Decimal.ROUND_HALF_UP)
    .toNumber();
};

/**
 * Calcula los 5 KPIs del ciclo de compra y la proyección Babilónica acumulada.
 */
export const calculateCycleKpis = (
  input: KpiCalculationInput,
): ShoppingCycleKpis => {
  const {
    budgetCap,
    blocks,
    priceBufferPercent,
    savingsPercent,
    debtPercent,
    history = [],
  } = input;

  const approvedAlta = getApprovedItems(blocks.ALTA);
  const approvedMedia = getApprovedItems(blocks.MEDIA);
  const approvedBaja = getApprovedItems(blocks.BAJA);
  const allApproved = [...approvedAlta, ...approvedMedia, ...approvedBaja];

  const altaProjectedCost = applyPriceBuffer(
    sumMoney(approvedAlta.map((item) => item.totalCost)),
    priceBufferPercent,
  );
  const mediaProjectedCost = applyPriceBuffer(
    sumMoney(approvedMedia.map((item) => item.totalCost)),
    priceBufferPercent,
  );
  const bajaProjectedCost = applyPriceBuffer(
    sumMoney(approvedBaja.map((item) => item.totalCost)),
    priceBufferPercent,
  );

  const totalFinalCost = sumMoney([
    altaProjectedCost,
    mediaProjectedCost,
    bajaProjectedCost,
  ]);

  const surplus = isLessThan(totalFinalCost, budgetCap)
    ? subtractMoney(budgetCap, totalFinalCost)
    : 0;

  // KPI 1: Tasa de Generación de Sobrante
  const surplusRatePercent = calculatePercentageOf(surplus, budgetCap, 1);

  // KPI 2: Índice de Cobertura Vital (si presupuesto < ALTA, es compra deficiente)
  const vitalCoveragePercent =
    altaProjectedCost === 0
      ? 100
      : Math.min(100, calculatePercentageOf(budgetCap, altaProjectedCost, 1));
  const isDeficientPurchase = isLessThan(vitalCoveragePercent, 100);

  // KPI 3: Índice de Calidad Costo-Beneficio del Carrito
  const cartQualityScore = calculateCartQualityScore(allApproved);

  // KPI 4: Ratio de Presión del Bloque Indispensable
  const vitalPressurePercent = calculatePercentageOf(
    altaProjectedCost,
    budgetCap,
    1,
  );

  // KPI 5: Reparto del Sobrante y Acelerador Babilónico Acumulado
  const surplusDistribution = distributeSurplus(
    surplus,
    savingsPercent,
    debtPercent,
  );
  const accumulatedImpact = calculateAccumulatedImpact(
    history,
    surplusDistribution,
  );

  return {
    surplusRatePercent,
    vitalCoveragePercent,
    isDeficientPurchase,
    cartQualityScore,
    vitalPressurePercent,
    surplusDistribution,
    accumulatedImpact,
  };
};