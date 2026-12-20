import Decimal from "decimal.js";

const DEFAULT_DECIMALS = 2;

export const roundMoney = (
  amount: number,
  decimals: number = DEFAULT_DECIMALS,
): number =>
  new Decimal(amount)
    .toDecimalPlaces(decimals, Decimal.ROUND_HALF_UP)
    .toNumber();

export const addMoney = (a: number, b: number): number =>
  roundMoney(new Decimal(a).plus(b).toNumber());

export const sumMoney = (amounts: readonly number[]): number =>
  roundMoney(
    amounts
      .reduce((acc, current) => acc.plus(current), new Decimal(0))
      .toNumber(),
  );

export const subtractMoney = (a: number, b: number): number =>
  roundMoney(new Decimal(a).minus(b).toNumber());

export const multiplyMoney = (a: number, b: number): number =>
  roundMoney(new Decimal(a).times(b).toNumber());

export const divideMoney = (
  dividend: number,
  divisor: number,
  decimals: number = DEFAULT_DECIMALS,
): number => {
  const divisorDecimal = new Decimal(divisor);
  if (divisorDecimal.isZero()) {
    return 0;
  }

  return new Decimal(dividend)
    .dividedBy(divisorDecimal)
    .toDecimalPlaces(decimals, Decimal.ROUND_HALF_UP)
    .toNumber();
};