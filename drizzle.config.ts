import { mkdirSync } from "node:fs";
import { defineConfig } from "drizzle-kit";

const databaseUrl = process.env.DATABASE_URL ?? "file:./data/jejaklab.db";

if (databaseUrl.startsWith("file:./data/")) {
  mkdirSync("./data", { recursive: true });
}

export default defineConfig({
  dialect: "sqlite",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dbCredentials: {
    url: databaseUrl,
  },
});
