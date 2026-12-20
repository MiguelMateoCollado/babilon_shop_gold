import { describe, expect, it } from "bun:test";
import {
  applyPercentage,
  applyPriceBuffer,
  calculatePercentageOf,
} from "../../../../src/domain/shared/money/money.percentages";

describe("money.percentages", () => {
  it("reparte el sobrante del escenario maestro (RD$ 400 en 30% y 70%)", () => {
    expect(applyPercentage(400, 30)).toBe(120);
    expect(applyPercentage(400, 70)).toBe(280);
  });

  it("aplica el margen de variación de precios (0%, 3% y 5%)", () => {
    expect(applyPriceBuffer(1000, 0)).toBe(1000);
    expect(applyPriceBuffer(1000, 3)).toBe(1030);
    expect(applyPriceBuffer(1000, 5)).toBe(1050);
  });

  it("calcula porcentajes sobre un total y devuelve 0 ante divisor 0", () => {
    expect(calculatePercentageOf(400, 8000)).toBe(5);
    expect(calculatePercentageOf(4344, 8000, 1)).toBe(54.3);
    expect(calculatePercentageOf(500, 0)).toBe(0);
  });
});