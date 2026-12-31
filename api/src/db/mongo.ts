import { Db, MongoClient } from "mongodb";
import { getEnv } from "../config/env";

let client: MongoClient | null = null;
let connected = false;

export function getMongoClient(): MongoClient {
  if (!client) {
    const env = getEnv();
    client = new MongoClient(env.MONGO_URI, {
      serverSelectionTimeoutMS: 3000,
      connectTimeoutMS: 3000,
    });
  }
  return client;
}

export async function connectMongo(): Promise<MongoClient> {
  const mongoClient = getMongoClient();
  if (!connected) {
    await mongoClient.connect();
    connected = true;
  }
  return mongoClient;
}

export async function getMongoDb(): Promise<Db> {
  const env = getEnv();
  const mongoClient = await connectMongo();
  return mongoClient.db(env.MONGO_DATABASE);
}

/**
 * Verifies MongoDB reachability using the admin/database ping command.
 */
export async function checkMongoHealth(): Promise<void> {
  const env = getEnv();
  const mongoClient = await connectMongo();
  await mongoClient.db(env.MONGO_DATABASE).command({ ping: 1 });
}

export async function closeMongoClient(): Promise<void> {
  if (client) {
    await client.close();
    client = null;
    connected = false;
  }
}
