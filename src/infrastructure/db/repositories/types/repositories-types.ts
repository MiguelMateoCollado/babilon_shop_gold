import type { SurplusDistribution } from "../../../../domain/shopping/kpi/kpi.types";
import type { ShoppingCyclePlan } from "../../../../domain/shopping/shopping.service";
import type { PersistedShoppingCycle } from "../../mappers/types/cycle.db-types";
import type { InventoryItem } from "../../../../domain/shopping/shopping.types";
import type { Product } from "../../../../domain/shopping/shopping.types";

export interface CyclesRepository {
  readonly createFromPlan: (
    plan: ShoppingCyclePlan,
    generateId?: () => string,
  ) => Promise<PersistedShoppingCycle>;
  readonly findAll: () => Promise<readonly PersistedShoppingCycle[]>;
  readonly findByIdWithItems: (
    id: string,
  ) => Promise<PersistedShoppingCycle | null>;
  readonly getSurplusHistory: () => Promise<readonly SurplusDistribution[]>;
}

export interface InventoryRepository {
  readonly findAll: () => Promise<readonly InventoryItem[]>;
  readonly findByProductId: (
    productId: string,
  ) => Promise<InventoryItem | null>;
  readonly upsert: (item: InventoryItem) => Promise<InventoryItem>;
  readonly removeByProductId: (productId: string) => Promise<boolean>;
}

export interface ProductsRepository {
  readonly findAll: () => Promise<readonly Product[]>;
  readonly findById: (id: string) => Promise<Product | null>;
  readonly create: (product: Product) => Promise<Product>;
  readonly update: (
    id: string,
    data: Omit<Product, "id">,
  ) => Promise<Product | null>;
  readonly remove: (id: string) => Promise<boolean>;
}
