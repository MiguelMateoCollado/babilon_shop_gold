import type { CyclesRepository } from "../../infrastructure/db/repositories/types/repositories-types";
import type { InventoryRepository } from "../../infrastructure/db/repositories/types/repositories-types";
import type { ProductsRepository } from "../../infrastructure/db/repositories/types/repositories-types";

export interface AppDependencies {
  readonly productsRepo: ProductsRepository;
  readonly inventoryRepo: InventoryRepository;
  readonly cyclesRepo: CyclesRepository;
}
