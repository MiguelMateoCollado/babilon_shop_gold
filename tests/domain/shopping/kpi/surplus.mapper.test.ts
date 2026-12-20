import { describe, expect, it } from "bun:test";
import {
  calculateAccumulatedImpact,
  distributeSurplus,
} from "../../../../src/domain/shopping/kpi/surplus.mapper";

describe("surplus.mapper", () => {
  it("reparte exactamente RD$ 400 en 30% Ahorro (+120) y 70% Deuda (+280)", () => {
    const distribution = distributeSurplus(400, 30, 70);

    expect(distribution.surplus).toBe(400);
    expect(distribution.savingsAmount).toBe(120);
    expect(distribution.debtAmount).toBe(280);
  });

  it("devuelve RD$ 0 en ambos destinos cuando el sobrante es 0 o negativo", () => {
    const distribution = distributeSurplus(0, 30, 70);

    expect(distribution.savingsAmount).toBe(0);
    expect(distribution.debtAmount).toBe(0);
  });

  it("acumula el Acelerador Babilónico a lo largo de múltiples ciclos", () => {
    const history = [
      distributeSurplus(300, 30, 70),
      distributeSurplus(500, 20, 80),
    ];
    const current = distributeSurplus(400, 30, 70);

    const impact = calculateAccumulatedImpact(history, current);

    expect(impact.totalCycles).toBe(3);
    expect(impact.accumulatedSavings).toBe(310);
    expect(impact.accumulatedDebt).toBe(890);
    expect(impact.totalAccumulatedSurplus).toBe(1200);
  });
});