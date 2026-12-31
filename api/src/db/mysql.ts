import mysql, { Pool } from "mysql2/promise";
import { getEnv } from "../config/env";

let pool: Pool | null = null;

export function getMySqlPool(): Pool {
  if (!pool) {
    const env = getEnv();
    pool = mysql.createPool({
      host: env.MYSQL_HOST,
      port: env.MYSQL_PORT,
      user: env.MYSQL_USER,
      password: env.MYSQL_PASSWORD,
      database: env.MYSQL_DATABASE,
      ssl: env.MYSQL_SSL ? {} : undefined,
      allowPublicKeyRetrieval: env.MYSQL_ALLOW_PUBLIC_KEY_RETRIEVAL,
      waitForConnections: true,
      connectionLimit: 10,
      connectTimeout: 3000,
    });
  }
  return pool;
}

/**
 * Verifies MySQL reachability using a lightweight SELECT 1 query.
 */
export async function checkMySqlHealth(): Promise<void> {
  const mysqlPool = getMySqlPool();
  await mysqlPool.query("SELECT 1");
}

export async function closeMySqlPool(): Promise<void> {
  if (pool) {
    await pool.end();
    pool = null;
  }
}
