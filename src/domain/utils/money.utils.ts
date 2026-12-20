import Decimal from "decimal.js";

const DEFAULT_DECIMALS = 2;

const toDecimal = (value: number): Decimal => new Decimal(value);

export const roundMoney = (
  amount: number,
  decimals: number = DEFAULT_DECIMALS,
): number => {
  return toDecimal(amount)
    .toDecimalPlaces(decimals, Decimal.ROUND_HALF_UP)
    .toNumber();
};

export const addMoney = (a: number, b: number): number => {
  return roundMoney(toDecimal(a).plus(b).toNumber());
};

export const sumMoney = (amounts: readonly number[]): number => {
  const total = amounts.reduce(
    (acc, current) => acc.plus(current),
    new Decimal(0),
  );
  return roundMoney(total.toNumber());
};

export const subtractMoney = (a: number, b: number): number => {
  return roundMoney(toDecimal(a).minus(b).toNumber());
};

export const multiplyMoney = (a: number, b: number): number => {
  return roundMoney(toDecimal(a).times(b).toNumber());
};

export const divideMoney = (
  dividend: number,
  divisor: number,
  decimals: number = DEFAULT_DECIMALS,
): number => {
  if (toDecimal(divisor).isZero()) {
    return 0;
  }
  return toDecimal(dividend)
    .dividedBy(divisor)
    .toDecimalPlaces(decimals, Decimal.ROUND_HALF_UP)
    .toNumber();
};

export const applyPercentage = (amount: number, percent: number): number => {
  return roundMoney(toDecimal(amount).times(percent).dividedBy(100).toNumber());
};

export const applyPriceBuffer = (
  amount: number,
  bufferPercent: number,
): number => {
  const factor = new Decimal(1).plus(toDecimal(bufferPercent).dividedBy(100));
  return roundMoney(toDecimal(amount).times(factor).toNumber());
};

export const calculatePercentageOf = (
  part: number,
  total: number,
  decimals: number = DEFAULT_DECIMALS,
): number => {
  if (toDecimal(total).isZero()) {
    return 0;
  }
  return toDecimal(part)
    .dividedBy(total)
    .times(100)
    .toDecimalPlaces(decimals, Decimal.ROUND_HALF_UP)
    .toNumber();
};

export const isEqualMoney = (a: number, b: number): boolean => {
  return toDecimal(roundMoney(a)).equals(roundMoney(b));
};

export const isGreaterThan = (a: number, b: number): boolean => {
  return toDecimal(roundMoney(a)).greaterThan(roundMoney(b));
};

export const isGreaterThanOrEqual = (a: number, b: number): boolean => {
  return toDecimal(roundMoney(a)).greaterThanOrEqualTo(roundMoney(b));
};

export const isLessThan = (a: number, b: number): boolean => {
  return toDecimal(roundMoney(a)).lessThan(roundMoney(b));
};

export const isLessThanOrEqual = (a: number, b: number): boolean => {
  return toDecimal(roundMoney(a)).lessThanOrEqualTo(roundMoney(b));
};