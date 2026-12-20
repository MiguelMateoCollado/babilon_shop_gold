import { describe, expect, it } from "bun:test";
import {
  isEqualMoney,
  isGreaterThan,
  isGreaterThanOrEqual,
  isLessThan,
  isLessThanOrEqual,
} from "../../../../src/domain/shared/money/money.comparisons";
import { addMoney } from "../../../../src/domain/shared/money/money.operations";

describe("money.comparisons", () => {
  it("compara montos normalizados con exactitud", () => {
    expect(isEqualMoney(0.3, addMoney(0.1, 0.2))).toBe(true);
    expect(isGreaterThan(100.01, 100)).toBe(true);
    expect(isGreaterThanOrEqual(100, 100)).toBe(true);
    expect(isLessThan(99.99, 100)).toBe(true);
    expect(isLessThanOrEqual(100, 100)).toBe(true);
  });
});