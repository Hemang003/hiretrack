/* Copyright (c) 2026 Hemang Parmar */
import { ensureSchema, pool } from "./index.js";
import { logger } from "../services/logger.service.js";

(async () => {
  try {
    await ensureSchema();
    logger.info("hiretrack.db.migrate_complete");
  } catch (err) {
    logger.error("hiretrack.db.migrate_failed", { error: String((err as Error).message) });
    process.exit(1);
  } finally {
    await pool.end();
  }
})();
