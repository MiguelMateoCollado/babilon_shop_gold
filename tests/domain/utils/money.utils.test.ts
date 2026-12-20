import { describe, expect, it } from "bun:test";
import {
  addMoney,
  applyPercentage,
  applyPriceBuffer,
  calculatePercentageOf,
  divideMoney,
  isEqualMoney,
  isGreaterThan,
  isGreaterThanOrEqual,
  isLessThan,
  isLessThanOrEqual,
  multiplyMoney,
  roundMoney,
  subtractMoney,
  sumMoney,
} from "../../../src/domain/utils/money.utils";

describe("money.utils", () => {
  it("resuelve con exactitud operaciones de punto flotante (0.1 + 0.2 = 0.3)", () => {
    expect(addMoney(0.1, 0.2)).toBe(0.3);
    expect(sumMoney([0.1, 0.2, 0.3])).toBe(0.6);
  });

  it("ejecuta sumas, restas, multiplicaciones y divisiones exactas", () => {
    expect(subtractMoney(8000, 7600)).toBe(400);
    expect(multiplyMoney(3, 19.99)).toBe(59.97);
    expect(divideMoney(400, 15)).toBe(26.67);
    expect(divideMoney(100, 0)).toBe(0);
  });

  it("reparte el sobrante del escenario maestro (RD$ 400 en 30% y 70%)", () => {
    expect(applyPercentage(400, 30)).toBe(120);
    expect(applyPercentage(400, 70)).toBe(280);
  });

  it("aplica correctamente el margen de variación de precios (buffer)", () => {
    expect(applyPriceBuffer(1000, 0)).toBe(1000);
    expect(applyPriceBuffer(1000, 3)).toBe(1030);
    expect(applyPriceBuffer(1000, 5)).toBe(1050);
  });

  it("calcula porcentajes sobre un total y protege contra división por cero", () => {
    expect(calculatePercentageOf(400, 8000)).toBe(5);
    expect(calculatePercentageOf(4344, 8000, 1)).toBe(54.3);
    expect(calculatePercentageOf(500, 0)).toBe(0);
  });

  it("redondea montos a 2 decimales con ROUND_HALF_UP", () => {
    expect(roundMoney(10.005)).toBe(10.01);
    expect(roundMoney(10.004)).toBe(10);
  });

  it("compara montos con exactitud", () => {
    expect(isEqualMoney(0.3, addMoney(0.1, 0.2))).toBe(true);
    expect(isGreaterThan(100.01, 100)).toBe(true);
    expect(isGreaterThanOrEqual(100, 100)).toBe(true);
    expect(isLessThan(99.99, 100)).toBe(true);
    expect(isLessThanOrEqual(100, 100)).toBe(true);
  });
});