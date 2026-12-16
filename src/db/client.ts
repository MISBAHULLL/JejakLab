import { mkdirSync } from "node:fs";
import path from "node:path";
import { type Client, createClient } from "@libsql/client";
import { type LibSQLDatabase, drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";

export type AppDatabase = LibSQLDatabase<typeof schema>;

export const DEFAULT_DATABASE_URL = "file:./data/jejaklab.db";

/**
 * Memastikan folder parent (misal ./data) sudah ada sebelum SQLite membuka file lokal.
 */
function ensureLocalDirectory(databaseUrl: string) {
  if (!databaseUrl.startsWith("file:")) {
    return;
  }

  const filePath = databaseUrl.slice("file:".length);
  if (!filePath || filePath === ":memory:") {
    return;
  }

  const dir = path.dirname(filePath);
  if (dir && dir !== ".") {
    mkdirSync(dir, { recursive: true });
  }
}

/**
 * Factory untuk membuat koneksi DB baru.
 * Dipakai oleh singleton produksi DAN oleh Vitest untuk SQLite ":memory:".
 */
export function createDatabase(
  url: string = process.env.DATABASE_URL ?? DEFAULT_DATABASE_URL
): { readonly client: Client; readonly db: AppDatabase } {
  ensureLocalDirectory(url);
  const client = createClient({ url });
  const db = drizzle(client, { schema });
  return { client, db };
}

// Global Singleton agar HMR Next.js dev tidak membocorkan koneksi baru tiap kali file disimpan
const globalForDb = globalThis as typeof globalThis & {
  __jejaklabDb?: { readonly client: Client; readonly db: AppDatabase };
};

const singleton = globalForDb.__jejaklabDb ?? createDatabase();

if (process.env.NODE_ENV !== "production") {
  globalForDb.__jejaklabDb = singleton;
}

export const dbClient: Client = singleton.client;
export const db: AppDatabase = singleton.db;
