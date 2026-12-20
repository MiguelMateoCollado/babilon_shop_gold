import Decimal from "decimal.js";
import { roundMoney } from "./money.operations";

const toNormalizedDecimal = (amount: number): Decimal =>
  new Decimal(roundMoney(amount));

export const isEqualMoney = (a: number, b: number): boolean =>
  toNormalizedDecimal(a).equals(toNormalizedDecimal(b));

export const isGreaterThan = (a: number, b: number): boolean =>
  toNormalizedDecimal(a).greaterThan(toNormalizedDecimal(b));

export const isGreaterThanOrEqual = (a: number, b: number): boolean =>
  toNormalizedDecimal(a).greaterThanOrEqualTo(toNormalizedDecimal(b));

export const isLessThan = (a: number, b: number): boolean =>
  toNormalizedDecimal(a).lessThan(toNormalizedDecimal(b));

export const isLessThanOrEqual = (a: number, b: number): boolean =>
  toNormalizedDecimal(a).lessThanOrEqualTo(toNormalizedDecimal(b));