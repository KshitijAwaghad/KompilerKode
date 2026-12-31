import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app";
import { parseEnv } from "../src/config/env";

describe("GET /health", () => {
  it("returns 200 ok when MySQL and MongoDB checks pass", async () => {
    const app = createApp({
      checkMySql: async () => undefined,
      checkMongo: async () => undefined,
      nodeEnv: "test",
    });

    const res = await request(app).get("/health");

    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
    expect(res.body.service).toBe("kompilerkode-api");
    expect(res.body.checks.mysql.status).toBe("up");
    expect(res.body.checks.mongodb.status).toBe("up");
    expect(typeof res.body.checks.mysql.latencyMs).toBe("number");
  });

  it("returns 503 degraded when MySQL check fails", async () => {
    const app = createApp({
      checkMySql: async () => {
        throw new Error("ECONNREFUSED mysql");
      },
      checkMongo: async () => undefined,
      nodeEnv: "test",
    });

    const res = await request(app).get("/health");

    expect(res.status).toBe(503);
    expect(res.body.status).toBe("degraded");
    expect(res.body.checks.mysql.status).toBe("down");
    expect(res.body.checks.mysql.error).toContain("ECONNREFUSED mysql");
    expect(res.body.checks.mongodb.status).toBe("up");
  });

  it("hides raw dependency errors in production mode", async () => {
    const app = createApp({
      checkMySql: async () => undefined,
      checkMongo: async () => {
        throw new Error("mongodb://secret-host failed");
      },
      nodeEnv: "production",
    });

    const res = await request(app).get("/health");

    expect(res.status).toBe(503);
    expect(res.body.checks.mongodb.status).toBe("down");
    expect(res.body.checks.mongodb.error).toBe("unavailable");
  });

  it("returns 404 JSON for unknown routes", async () => {
    const app = createApp({
      checkMySql: async () => undefined,
      checkMongo: async () => undefined,
    });

    const res = await request(app).get("/does-not-exist");

    expect(res.status).toBe(404);
    expect(res.body.error).toBe("Not Found");
  });
});

describe("parseEnv", () => {
  it("accepts a valid environment configuration", () => {
    const parsed = parseEnv({
      NODE_ENV: "development",
      PORT: "4000",
      MYSQL_HOST: "127.0.0.1",
      MYSQL_PORT: "3306",
      MYSQL_USER: "kompilerkode",
      MYSQL_PASSWORD: "secret",
      MYSQL_DATABASE: "kompilerkode",
      MONGO_URI: "mongodb://127.0.0.1:27017/kompilerkode",
      MONGO_DATABASE: "kompilerkode",
    });

    expect(parsed.PORT).toBe(4000);
    expect(parsed.MYSQL_PORT).toBe(3306);
    expect(parsed.MYSQL_SSL).toBe(false);
    expect(parsed.MYSQL_ALLOW_PUBLIC_KEY_RETRIEVAL).toBe(true);
  });

  it("defaults to TLS and disables public key retrieval in production", () => {
    const parsed = parseEnv({
      NODE_ENV: "production",
      PORT: "4000",
      MYSQL_HOST: "db.example.com",
      MYSQL_PORT: "3306",
      MYSQL_USER: "kompilerkode",
      MYSQL_PASSWORD: "secret",
      MYSQL_DATABASE: "kompilerkode",
      MONGO_URI: "mongodb://db.example.com:27017/kompilerkode",
      MONGO_DATABASE: "kompilerkode",
    });

    expect(parsed.MYSQL_SSL).toBe(true);
    expect(parsed.MYSQL_ALLOW_PUBLIC_KEY_RETRIEVAL).toBe(false);
  });

  it("throws a clear error when required variables are missing or invalid", () => {
    expect(() =>
      parseEnv({
        PORT: "not-a-number",
      })
    ).toThrow(/Invalid environment configuration/);
  });
});
