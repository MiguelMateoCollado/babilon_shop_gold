import type {
  CreateCycleResponse,
  CycleExecutionBody,
  CyclesImpactResponse,
} from "../../../../../../src/api/routes/types/cycles-routes.types";
import type {
  ShoppingCyclePlan
} from "../../../../../../src/domain/shopping/shopping.service";
import type { SurplusDistribution } from "../../../../../../src/domain/shopping/kpi/kpi.types";
import type {
  InventoryItem,
  Product,
} from "../../../../../../src/domain/shopping/shopping.types";
import type { PersistedShoppingCycle } from "../../../../../../src/infrastructure/db/mappers/types/cycle.db-types";
import type { ActiveCycleChecklist } from "../../../../../../src/infrastructure/db/repositories/types/repositories-types";

export interface HealthResponse {
  readonly status: string;
  readonly timestamp: string;
}

export interface ApiClientConfig {
  readonly baseUrl: string;
}

export interface DesktopApiClient {
  readonly getHealth: () => Promise<HealthResponse>;
  readonly listProducts: () => Promise<readonly Product[]>;
  readonly createProduct: (
    product: Omit<Product, "id"> & { readonly id?: string },
  ) => Promise<Product>;
  readonly updateProduct: (
    id: string,
    product: Omit<Product, "id">,
  ) => Promise<Product>;
  readonly deleteProduct: (id: string) => Promise<void>;
  readonly listInventory: () => Promise<readonly InventoryItem[]>;
  readonly upsertInventory: (item: InventoryItem) => Promise<InventoryItem>;
  readonly simulateCycle: (
    payload: CycleExecutionBody,
  ) => Promise<ShoppingCyclePlan>;
  readonly createCycle: (
    payload: CycleExecutionBody,
  ) => Promise<CreateCycleResponse>;
  readonly listCycles: () => Promise<readonly PersistedShoppingCycle[]>;
  readonly getCycleById: (id: string) => Promise<PersistedShoppingCycle>;
  readonly getCyclesImpact: () => Promise<CyclesImpactResponse>;
  readonly getActiveChecklist: () => Promise<ActiveCycleChecklist>;
  readonly getSurplusHistory: () => Promise<readonly SurplusDistribution[]>;
}