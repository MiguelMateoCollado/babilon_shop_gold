import { describe, expect, it } from "bun:test";
import {
  addMoney,
  divideMoney,
  multiplyMoney,
  roundMoney,
  subtractMoney,
  sumMoney,
} from "../../../../src/domain/shared/money/money.operations";

describe("money.operations", () => {
  it("resuelve aritmética de punto flotante con exactitud", () => {
    expect(addMoney(0.1, 0.2)).toBe(0.3);
    expect(sumMoney([0.1, 0.2, 0.3])).toBe(0.6);
  });

  it("ejecuta restas, multiplicaciones y divisiones exactas", () => {
    expect(subtractMoney(8000, 7600)).toBe(400);
    expect(multiplyMoney(3, 19.99)).toBe(59.97);
    expect(divideMoney(400, 15)).toBe(26.67);
    expect(divideMoney(100, 0)).toBe(0);
  });

  it("redondea a 2 decimales con ROUND_HALF_UP", () => {
    expect(roundMoney(10.005)).toBe(10.01);
    expect(roundMoney(10.004)).toBe(10);
  });
});