import { describe, expect, it } from "bun:test";
import dayjs from "dayjs";
import { mapProductsToNetDemand } from "../../../../src/domain/shopping/demand/demand.mapper";
import type {
  InventoryItem,
  Product,
} from "../../../../src/domain/shopping/shopping.types";

const CYCLE_START = dayjs("2026-12-01");

const UUID_ARROZ = "01950a1b-7c3e-7000-8000-000000000001";
const UUID_LECHE = "01950a1b-7c3e-7000-8000-000000000002";
const UUID_DETERGENTE = "01950a1b-7c3e-7000-8000-000000000003";
const UUID_HUEVOS = "01950a1b-7c3e-7000-8000-000000000004";
const UUID_POLLO = "01950a1b-7c3e-7000-8000-000000000005";

describe("demand.mapper — mapProductsToNetDemand", () => {
  it("CA-02: calcula demanda neta exacta con vencimiento y redondeo según unidad", () => {
    const products: readonly Product[] = [
      {
        id: UUID_ARROZ,
        name: "Arroz 5 lb",
        functionalCategory: "granos",
        unitOfMeasure: "paquete",
        unitPrice: 200,
        yieldDays: 7.5,
        impactLevel: "CRITICO",
      },
      {
        id: UUID_LECHE,
        name: "Leche entera",
        functionalCategory: "lacteos",
        unitOfMeasure: "litro",
        unitPrice: 85,
        yieldDays: 5,
        impactLevel: "CRITICO",
      },
    ];

    const inventory: readonly InventoryItem[] = [
      {
        productId: UUID_LECHE,
        currentQuantity: 2,
        expirationDate: dayjs("2026-12-04").toDate(),
      },
    ];

    const [arroz, leche] = mapProductsToNetDemand(
      products,
      inventory,
      15,
      CYCLE_START,
    );

    expect(arroz?.grossDemand).toBe(2);
    expect(arroz?.usefulInventory).toBe(0);
    expect(arroz?.netQuantity).toBe(2);
    expect(arroz?.isCoveredByInventory).toBe(false);

    expect(leche?.grossDemand).toBe(3);
    expect(leche?.usefulInventory).toBe(0.6);
    expect(leche?.netQuantity).toBe(2.4);
    expect(leche?.coveragePercent).toBe(20);
    expect(leche?.isCoveredByInventory).toBe(false);
  });

  it("devuelve demanda neta 0 cuando el inventario cubre todo el ciclo", () => {
    const products: readonly Product[] = [
      {
        id: UUID_DETERGENTE,
        name: "Detergente líquido",
        functionalCategory: "limpieza",
        unitOfMeasure: "unidad",
        unitPrice: 1100,
        yieldDays: 30,
        impactLevel: "OPERATIVO",
      },
    ];

    const inventory: readonly InventoryItem[] = [
      { productId: UUID_DETERGENTE, currentQuantity: 1 },
    ];

    const [detergente] = mapProductsToNetDemand(
      products,
      inventory,
      15,
      CYCLE_START,
    );

    expect(detergente?.grossDemand).toBe(0.5);
    expect(detergente?.usefulInventory).toBe(1);
    expect(detergente?.netQuantity).toBe(0);
    expect(detergente?.coveragePercent).toBe(100);
    expect(detergente?.isCoveredByInventory).toBe(true);
  });

  it("redondea hacia arriba unidades indivisibles y conserva decimales en libra", () => {
    const products: readonly Product[] = [
      {
        id: UUID_HUEVOS,
        name: "Cartón de huevos",
        functionalCategory: "proteinas",
        unitOfMeasure: "unidad",
        unitPrice: 250,
        yieldDays: 6,
        impactLevel: "CRITICO",
      },
      {
        id: UUID_POLLO,
        name: "Pechuga de pollo",
        functionalCategory: "proteinas",
        unitOfMeasure: "libra",
        unitPrice: 140,
        yieldDays: 6,
        impactLevel: "CRITICO",
      },
    ];

    const inventory: readonly InventoryItem[] = [
      { productId: UUID_HUEVOS, currentQuantity: 1 },
      { productId: UUID_POLLO, currentQuantity: 1 },
    ];

    const [huevos, pollo] = mapProductsToNetDemand(
      products,
      inventory,
      15,
      CYCLE_START,
    );

    expect(huevos?.netQuantity).toBe(2);
    expect(pollo?.netQuantity).toBe(1.5);
  });

  it("descarta inventario vencido en o antes de cycleStartDate", () => {
    const products: readonly Product[] = [
      {
        id: UUID_LECHE,
        name: "Leche entera",
        functionalCategory: "lacteos",
        unitOfMeasure: "litro",
        unitPrice: 85,
        yieldDays: 5,
        impactLevel: "CRITICO",
      },
    ];

    const inventory: readonly InventoryItem[] = [
      {
        productId: UUID_LECHE,
        currentQuantity: 3,
        expirationDate: dayjs("2026-12-01").toDate(),
      },
    ];

    const [leche] = mapProductsToNetDemand(
      products,
      inventory,
      15,
      CYCLE_START,
    );

    expect(leche?.usefulInventory).toBe(0);
    expect(leche?.netQuantity).toBe(3);
  });
});