import Decimal from "decimal.js";
import { roundMoney } from "./money.operations";

const DEFAULT_PERCENT_DECIMALS = 2;

export const applyPercentage = (amount: number, percent: number): number =>
  roundMoney(
    new Decimal(amount).times(percent).dividedBy(100).toNumber(),
  );

export const applyPriceBuffer = (
  amount: number,
  bufferPercent: number,
): number => {
  const factor = new Decimal(1).plus(new Decimal(bufferPercent).dividedBy(100));
  return roundMoney(new Decimal(amount).times(factor).toNumber());
};

export const calculatePercentageOf = (
  part: number,
  total: number,
  decimals: number = DEFAULT_PERCENT_DECIMALS,
): number => {
  const totalDecimal = new Decimal(total);
  if (totalDecimal.isZero()) {
    return 0;
  }

  return new Decimal(part)
    .dividedBy(totalDecimal)
    .times(100)
    .toDecimalPlaces(decimals, Decimal.ROUND_HALF_UP)
    .toNumber();
};