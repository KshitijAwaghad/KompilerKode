import { createApp } from "./app";
import { getEnv } from "./config/env";
import { closeMongoClient, connectMongo } from "./db/mongo";
import { closeMySqlPool } from "./db/mysql";

async function startServer(): Promise<void> {
  const env = getEnv();

  try {
    await connectMongo();
  } catch (err) {
    console.warn(
      "[api] Warning: Initial MongoDB connection failed; /health will report degraded until it is reachable.",
      err instanceof Error ? err.message : err
    );
  }

  const app = createApp({ nodeEnv: env.NODE_ENV });
  const server = app.listen(env.PORT, () => {
    console.log(`[api] KompilerKode API listening on http://localhost:${env.PORT}`);
  });

  const shutdown = async (signal: string) => {
    console.log(`[api] Received ${signal}, shutting down gracefully...`);
    server.close(async () => {
      await Promise.allSettled([closeMySqlPool(), closeMongoClient()]);
      process.exit(0);
    });
  };

  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
}

void startServer();
