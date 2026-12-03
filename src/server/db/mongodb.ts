import { MongoClient, type Db } from "mongodb";
import { attachDatabasePool } from "@vercel/functions";

// Kept on globalThis so hot reloads in development reuse one client
const globalForMongo = globalThis as typeof globalThis & {
  mongoClient?: MongoClient;
};

export function getMongoClient(): MongoClient {
  if (globalForMongo.mongoClient) return globalForMongo.mongoClient;

  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) throw new Error("Missing MONGODB_URI in environment variables");

  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 8000 });
  attachDatabasePool(client);
  globalForMongo.mongoClient = client;
  return client;
}

export function getDb(): Db {
  return getMongoClient().db(process.env.MONGODB_DB ?? "vibra");
}
