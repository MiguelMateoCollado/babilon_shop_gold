import {
  addMoney,
  subtractMoney,
  sumMoney,
} from "../../shared/money/money.operations";
import { applyPercentage } from "../../shared/money/money.percentages";
import type {
  AccumulatedBabylonianImpact,
  SurplusDistribution,
} from "./kpi.types";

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
  const debtAmount = subtractMoney(surplus, savingsAmount);

  return {
    surplus,
    savingsPercent,
    debtPercent,
    savingsAmount,
    debtAmount,
  };
};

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

  return {
    totalCycles: allDistributions.length,
    accumulatedSavings,
    accumulatedDebt,
    totalAccumulatedSurplus: addMoney(accumulatedSavings, accumulatedDebt),
  };
};