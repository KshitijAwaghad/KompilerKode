import { Router } from "express";

export type DependencyCheckFn = () => Promise<void>;

export interface HealthDependencies {
  checkMySql: DependencyCheckFn;
  checkMongo: DependencyCheckFn;
  nodeEnv?: string;
}

interface DependencyHealthResult {
  status: "up" | "down";
  latencyMs: number;
  error?: string;
}

async function runCheck(
  fn: DependencyCheckFn,
  exposeErrors: boolean
): Promise<DependencyHealthResult> {
  const start = performance.now();
  try {
    await fn();
    return {
      status: "up",
      latencyMs: Math.round(performance.now() - start),
    };
  } catch (err) {
    const latencyMs = Math.round(performance.now() - start);
    const error = exposeErrors
      ? err instanceof Error
        ? err.message
        : "Connection check failed"
      : "unavailable";
    return {
      status: "down",
      latencyMs,
      error,
    };
  }
}

export function createHealthRouter(deps: HealthDependencies): Router {
  const router = Router();
  const exposeErrors = (deps.nodeEnv ?? process.env.NODE_ENV) !== "production";

  router.get("/health", async (_req, res) => {
    const [mysql, mongodb] = await Promise.all([
      runCheck(deps.checkMySql, exposeErrors),
      runCheck(deps.checkMongo, exposeErrors),
    ]);

    const allHealthy = mysql.status === "up" && mongodb.status === "up";
    const statusCode = allHealthy ? 200 : 503;

    res.status(statusCode).json({
      status: allHealthy ? "ok" : "degraded",
      service: "kompilerkode-api",
      uptimeSeconds: Number(process.uptime().toFixed(2)),
      timestamp: new Date().toISOString(),
      checks: {
        mysql,
        mongodb,
      },
    });
  });

  return router;
}
