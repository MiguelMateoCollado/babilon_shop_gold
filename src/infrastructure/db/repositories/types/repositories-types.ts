import type { SurplusDistribution } from "../../../../domain/shopping/kpi/kpi.types";
import type { ShoppingCyclePlan } from "../../../../domain/shopping/shopping.service";
import type { PersistedShoppingCycle } from "../../mappers/types/cycle.db-types";
import type { InventoryItem } from "../../../../domain/shopping/shopping.types";
import type { Product } from "../../../../domain/shopping/shopping.types";
import type { PersistedCycleItem } from "../../mappers/types/cycle.db-types";

export interface ActiveCycleChecklist {
  readonly cycleId: string;
  readonly cycleStartDate: Date;
  readonly budgetCap: number;
  readonly totalAllocated: number;
  readonly items: readonly PersistedCycleItem[];
}

export interface PurchaseUpdateResult {
  readonly itemId: string;
  readonly isPurchased: boolean;
  readonly purchasedAt: Date | null;
}

export interface CyclesRepository {
  readonly createFromPlan: (
    plan: ShoppingCyclePlan,
    generateId?: () => string,
  ) => Promise<PersistedShoppingCycle>;
  readonly findAll: () => Promise<readonly PersistedShoppingCycle[]>;
  readonly findByIdWithItems: (
    id: string,
  ) => Promise<PersistedShoppingCycle | null>;
  readonly findLatestActiveChecklist: () => Promise<ActiveCycleChecklist | null>;
  readonly updateItemPurchaseState: (
    cycleId: string,
    itemId: string,
    isPurchased: boolean,
    now?: Date,
  ) => Promise<PurchaseUpdateResult | null>;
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
