import { Database } from "bun:sqlite";
import { type BunSQLiteDatabase, drizzle } from "drizzle-orm/bun-sqlite";

export interface DbClientOptions {
  readonly databaseUrl?: string;
}

export interface DbClient {
  readonly db: BunSQLiteDatabase;
  readonly sqlite: Database;
  readonly close: () => void;
}

export const createDbClient = (options: DbClientOptions = {}): DbClient => {
  const filename =
    options.databaseUrl ?? process.env["DATABASE_URL"] ?? "./dev.db";
  const sqlite = new Database(filename, { create: true });

  // Activa integridad referencial (ON DELETE CASCADE)
  sqlite.run("PRAGMA foreign_keys = ON;");

  if (filename !== ":memory:") {
    sqlite.run("PRAGMA journal_mode = WAL;");
  }

  const db = drizzle(sqlite);

  return {
    db,
    sqlite,
    close: () => sqlite.close(),
  };
};