import { Elysia } from "elysia";
import type { AppDependencies } from "./types/app.types";
import { errorHandlerPlugin } from "./middlewares/error.handler";

export const createApp = (_deps: AppDependencies) =>
  new Elysia({ name: "babilonia-compras-api" })
    .use(errorHandlerPlugin)
    .get("/health", () => ({
      status: "ok",
      timestamp: new Date().toISOString(),
    }));

export type App = ReturnType<typeof createApp>;
