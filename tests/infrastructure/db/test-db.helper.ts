import { migrate } from "drizzle-orm/libsql/migrator";
import {
  createDbClient,
  type DbClient,
} from "../../../src/infrastructure/db/db.client";

export const createTestDb = async (): Promise<DbClient> => {
  const dbClient = createDbClient({ url: ":memory:" });
  await dbClient.client.execute("PRAGMA foreign_keys = ON;");
  await migrate(dbClient.db, { migrationsFolder: "./drizzle" });
  return dbClient;
};
