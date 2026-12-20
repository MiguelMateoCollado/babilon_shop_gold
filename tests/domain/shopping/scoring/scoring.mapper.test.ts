import { describe, expect, it } from "bun:test";
import type { DemandCalculationItem } from "../../../../src/domain/shopping/demand/demand.types";
import {
  calculateCostBenefitScore,
  calculateDailyCost,
  scoreAndGroupItems,
} from "../../../../src/domain/shopping/scoring/scoring.mapper";
import type { Product } from "../../../../src/domain/shopping/shopping.types";

const UUID_ARROZ = "01950a1b-7c3e-7000-8000-000000000001";
const UUID_DETERGENTE = "01950a1b-7c3e-7000-8000-000000000002";
const UUID_SALSA = "01950a1b-7c3e-7000-8000-000000000003";
const UUID_REFRESCO = "01950a1b-7c3e-7000-8000-000000000004";

const makeDemandItem = (
  product: Product,
  netQuantity: number,
  coveragePercent = 0,
): DemandCalculationItem => ({
  product,
  grossDemand: netQuantity,
  usefulInventory: 0,
  netQuantity,
  coveragePercent,
  isCoveredByInventory: netQuantity === 0,
});

describe("scoring.mapper", () => {
  it("calcula puntajes acotados en [1, 10] y devuelve 10 cuando unitPrice === 0", () => {
    const arrozScore = calculateCostBenefitScore({
      unitPrice: 400,
      yieldDays: 15,
      impactLevel: "CRITICO",
    });
    const detergenteScore = calculateCostBenefitScore({
      unitPrice: 1100,
      yieldDays: 30,
      impactLevel: "OPERATIVO",
    });
    const refrescoScore = calculateCostBenefitScore({
      unitPrice: 550,
      yieldDays: 4,
      impactLevel: "PRESCINDIBLE",
    });

    expect(calculateDailyCost(400, 15)).toBe(26.67);
    expect(arrozScore).toBeGreaterThan(detergenteScore);
    expect(detergenteScore).toBeGreaterThan(refrescoScore);
    expect(
      calculateCostBenefitScore({
        unitPrice: 0,
        yieldDays: 10,
        impactLevel: "PRESCINDIBLE",
      }),
    ).toBe(10);
  });

  it("separa ítems cubiertos y agrupa en ALTA, MEDIA y BAJA ordenados por score", () => {
    const arroz: Product = {
      id: UUID_ARROZ,
      name: "Arroz 10 lb",
      functionalCategory: "granos",
      unitOfMeasure: "paquete",
      unitPrice: 400,
      yieldDays: 15,
      impactLevel: "CRITICO",
    };
    const detergente: Product = {
      id: UUID_DETERGENTE,
      name: "Detergente Galón",
      functionalCategory: "limpieza",
      unitOfMeasure: "unidad",
      unitPrice: 1100,
      yieldDays: 30,
      impactLevel: "OPERATIVO",
    };
    const salsa: Product = {
      id: UUID_SALSA,
      name: "Salsa gourmet",
      functionalCategory: "condimentos",
      unitOfMeasure: "unidad",
      unitPrice: 650,
      yieldDays: 20,
      impactLevel: "PRESCINDIBLE",
    };
    const refresco: Product = {
      id: UUID_REFRESCO,
      name: "Refrescos y jugos",
      functionalCategory: "bebidas",
      unitOfMeasure: "paquete",
      unitPrice: 550,
      yieldDays: 4,
      impactLevel: "PRESCINDIBLE",
    };

    const grouped = scoreAndGroupItems(
      [
        makeDemandItem(salsa, 1),
        makeDemandItem(detergente, 1),
        makeDemandItem(arroz, 0, 100),
        makeDemandItem(refresco, 1),
      ],
      {
        priorityOverrides: { [UUID_SALSA]: "MEDIA" },
      },
    );

    expect(grouped.coveredByInventory).toHaveLength(1);
    expect(grouped.ALTA).toHaveLength(0);
    expect(grouped.MEDIA.map((item) => item.productId)).toEqual([
      UUID_DETERGENTE,
      UUID_SALSA,
    ]);
    expect(grouped.BAJA.map((item) => item.productId)).toEqual([UUID_REFRESCO]);
  });
});