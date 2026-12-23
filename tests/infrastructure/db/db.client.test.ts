import { describe, expect, it } from "bun:test";
import { createDbClient } from "../../../src/infrastructure/db/db.client";
describe("db.client (libsql)", () => {
  it("conecta en memoria y ejecuta una consulta con Drizzle", async () => {
    const { db, close } = createDbClient({ url: ":memory:" });

    try {
      const result = await db.all("select 1 as ok");
      expect(result).toEqual([{ ok: 1 }]);
    } finally {
      close();
    }
  });
});
