import type { ApiErrorResponse } from "../../../../../src/api/errors/http-error";
import type { CreateCycleResponse,
  CyclesImpactResponse } from "../../../../../src/api/routes/types/cycles-routes.types";
import type { ShoppingCyclePlan, } from "../../../../../src/domain/shopping/shopping.service";
import type { SurplusDistribution } from "../../../../../src/domain/shopping/kpi/kpi.types";
import type { InventoryItem,Product } from "../../../../../src/domain/shopping/shopping.types";
import type { PersistedShoppingCycle } from "../../../../../src/infrastructure/db/mappers/types/cycle.db-types";
import type { ActiveCycleChecklist } from "../../../../../src/infrastructure/db/repositories/types/repositories-types";
import type {
  ApiClientConfig,
  DesktopApiClient,
  HealthResponse,
} from "./types/api-client.types";

const normalizeBaseUrl = (url: string): string => url.replace(/\/+$/, "");

const createRequester = (baseUrl: string) => {
  const root = normalizeBaseUrl(baseUrl);

  return async <TResponse>(
    path: string,
    init: RequestInit = {},
  ): Promise<TResponse> => {
    const hasBody = init.body !== undefined;
    const response = await fetch(`${root}${path}`, {
      ...init,
      headers: {
        ...(hasBody ? { "content-type": "application/json" } : {}),
        ...(init.headers ?? {}),
      },
    });

    if (response.status === 204) {
      return undefined as TResponse;
    }

    if (!response.ok) {
      let message = `Error HTTP ${response.status}`;
      try {
        const parsed = (await response.json()) as Partial<ApiErrorResponse>;
        if (parsed.error?.message) {
          message = parsed.error.message;
        }
      } catch {
        // Mantiene el mensaje HTTP base si el cuerpo no es JSON
      }
      throw new Error(message);
    }

    return (await response.json()) as TResponse;
  };
};

export const createDesktopApiClient = (
  config: ApiClientConfig,
): DesktopApiClient => {
  const request = createRequester(config.baseUrl);

  return {
    getHealth: () => request<HealthResponse>("/health"),

    listProducts: () => request<readonly Product[]>("/api/products"),

    createProduct: (product) =>
      request<Product>("/api/products", {
        method: "POST",
        body: JSON.stringify(product),
      }),

    updateProduct: (id, product) =>
      request<Product>(`/api/products/${id}`, {
        method: "PUT",
        body: JSON.stringify(product),
      }),

    deleteProduct: (id) =>
      request<void>(`/api/products/${id}`, {
        method: "DELETE",
      }),

    listInventory: () => request<readonly InventoryItem[]>("/api/inventory"),

    upsertInventory: (item) =>
      request<InventoryItem>(`/api/inventory/${item.productId}`, {
        method: "PUT",
        body: JSON.stringify({
          currentQuantity: item.currentQuantity,
          ...(item.expirationDate ? { expirationDate: item.expirationDate } : {}),
        }),
      }),

    simulateCycle: (payload) =>
      request<ShoppingCyclePlan>("/api/cycles/simulate", {
        method: "POST",
        body: JSON.stringify(payload),
      }),

    createCycle: (payload) =>
      request<CreateCycleResponse>("/api/cycles", {
        method: "POST",
        body: JSON.stringify(payload),
      }),

    listCycles: () => request<readonly PersistedShoppingCycle[]>("/api/cycles"),

    getCycleById: (id) => request<PersistedShoppingCycle>(`/api/cycles/${id}`),

    getCyclesImpact: () => request<CyclesImpactResponse>("/api/cycles/impact"),

    getActiveChecklist: () =>
      request<ActiveCycleChecklist>("/api/cycles/active"),

    getSurplusHistory: async () => {
      const impact = await request<CyclesImpactResponse>("/api/cycles/impact");
      return impact.history as readonly SurplusDistribution[];
    },
  };
};