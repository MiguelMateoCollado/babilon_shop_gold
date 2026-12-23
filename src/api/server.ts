import { createDbClient } from "../infrastructure/db/db.client";
import { createCyclesRepository } from "../infrastructure/db/repositories/cycles.repository";
import { createInventoryRepository } from "../infrastructure/db/repositories/inventory.repository";
import { createProductsRepository } from "../infrastructure/db/repositories/products.repository";
import { createApp } from "./app";

const port = Number(process.env["PORT"] ?? 3000);
const dbClient = createDbClient();

const app = createApp({
  productsRepo: createProductsRepository(dbClient.db),
  inventoryRepo: createInventoryRepository(dbClient.db),
  cyclesRepo: createCyclesRepository(dbClient.db),
});

app.listen(port);

console.log(`Babilonia Compras API escuchando en http://localhost:${port}`);
