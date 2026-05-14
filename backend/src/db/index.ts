/* Copyright (c) 2026 Hemang Parmar */
import { Pool, PoolClient, QueryResult, QueryResultRow } from "pg";
import { config } from "../config.js";
import { logger } from "../services/logger.service.js";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

export const pool = new Pool({
  connectionString: config.db.url,
  max: 20,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 10_000
});

pool.on("error", (err) => logger.error("hiretrack.db.pool_error", { error: err.message }));

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[]
): Promise<QueryResult<T>> {
  const started = Date.now();
  const res = await pool.query<T>(text, params as never);
  const duration = Date.now() - started;
  if (duration > 250) {
    logger.warn("hiretrack.db.slow_query", { duration, sql: text.slice(0, 200) });
  }
  return res;
}

export async function withTx<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export async function ensureSchema(): Promise<void> {
  // Resolved relative to this compiled module — works in both dev (tsx) and
  // production (tsc → dist/db/index.js with migrations/ alongside).
  const migrationsDir = join(__dirname, "migrations");
  const files = readdirSync(migrationsDir).filter((f) => f.endsWith(".sql")).sort();
  for (const file of files) {
    const sql = readFileSync(join(migrationsDir, file), "utf-8");
    try {
      await pool.query(sql);
      logger.info("hiretrack.db.migration_applied", { file });
    } catch (err) {
      logger.error("hiretrack.db.migration_failed", { file, error: String((err as Error).message) });
      throw err;
    }
  }
}
