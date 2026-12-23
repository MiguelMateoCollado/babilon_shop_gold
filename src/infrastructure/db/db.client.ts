import { type Client, createClient } from "@libsql/client";
import { drizzle, type LibSQLDatabase } from "drizzle-orm/libsql";
export interface DbClientOptions {
  readonly url?: string;
  readonly authToken?: string;
}

export interface DbClient {
  readonly db: LibSQLDatabase;
  readonly client: Client;
  readonly close: () => void;
}
export const createDbClient = (options: DbClientOptions = {}): DbClient => {
  const url = options.url ?? process.env["DATABASE_URL"] ?? "file:./dev.db";
  const authToken = options.authToken ?? process.env["DATABASE_AUTH_TOKEN"];

  const client = createClient({
    url,
    ...(authToken ? { authToken } : {}),
  });

  const db = drizzle({ client });

  return {
    db,
    client,
    close: () => client.close(),
  };
};
