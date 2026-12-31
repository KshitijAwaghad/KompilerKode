import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";
import { z } from "zod";

const booleanString = z
  .enum(["true", "false"])
  .transform((value) => value === "true");

const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    MYSQL_HOST: z.string().min(1, "MYSQL_HOST is required"),
    MYSQL_PORT: z.coerce.number().int().min(1).max(65535).default(3306),
    MYSQL_USER: z.string().min(1, "MYSQL_USER is required"),
    MYSQL_PASSWORD: z.string().min(1, "MYSQL_PASSWORD is required"),
    MYSQL_DATABASE: z.string().min(1, "MYSQL_DATABASE is required"),
    MYSQL_SSL: booleanString.optional(),
    MYSQL_ALLOW_PUBLIC_KEY_RETRIEVAL: booleanString.optional(),
    MONGO_URI: z.string().min(1, "MONGO_URI is required"),
    MONGO_DATABASE: z.string().min(1, "MONGO_DATABASE is required").default("kompilerkode"),
  })
  .transform((data) => {
    const mysqlSsl = data.MYSQL_SSL ?? data.NODE_ENV === "production";
    const mysqlAllowPublicKeyRetrieval =
      data.MYSQL_ALLOW_PUBLIC_KEY_RETRIEVAL ??
      (data.NODE_ENV !== "production" && !mysqlSsl);

    return {
      ...data,
      MYSQL_SSL: mysqlSsl,
      MYSQL_ALLOW_PUBLIC_KEY_RETRIEVAL: mysqlAllowPublicKeyRetrieval,
    };
  });

export type AppEnv = z.infer<typeof envSchema>;

/**
 * Loads the nearest .env file (service-local first, then repository root)
 * without overriding already-set process environment variables.
 */
export function loadDotEnv(): void {
  const candidates = [
    path.resolve(process.cwd(), ".env"),
    path.resolve(process.cwd(), "../.env"),
    path.resolve(__dirname, "../../../.env"),
  ];

  for (const envPath of candidates) {
    if (fs.existsSync(envPath)) {
      dotenv.config({ path: envPath });
      return;
    }
  }
}

/**
 * Parses and validates raw environment variables using Zod.
 * Throws a descriptive Error if any required setting is missing or invalid.
 */
export function parseEnv(rawEnv: Record<string, string | undefined>): AppEnv {
  const result = envSchema.safeParse(rawEnv);
  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => `${issue.path.join(".") || "env"}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid environment configuration: ${issues}`);
  }
  return result.data;
}

let cachedEnv: AppEnv | null = null;

export function getEnv(): AppEnv {
  if (!cachedEnv) {
    loadDotEnv();
    cachedEnv = parseEnv(process.env);
  }
  return cachedEnv;
}
