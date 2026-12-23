import { PrismaLibSql } from "@prisma/adapter-libsql";
import { PrismaClient } from "../../../generated/prisma/client";

export interface PrismaClientOptions {
  readonly databaseUrl?: string;
}

export const createPrismaClient = (
  options: PrismaClientOptions = {},
): PrismaClient => {
  const url = options.databaseUrl ?? process.env["DATABASE_URL"] ?? "file:./dev.db";
  const adapter = new PrismaLibSql({ url });

  return new PrismaClient({ adapter });
};