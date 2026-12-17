import { MongoClient, ServerApiVersion } from "mongodb";
import { env } from "./env.js";

// Reuse one client across serverless invocations.
let clientPromise = globalThis.__lifedropMongo;

function getClient() {
  if (!clientPromise) {
    const client = new MongoClient(env.mongoUri, {
      serverApi: { version: ServerApiVersion.v1, strict: false, deprecationErrors: true },
    });
    clientPromise = client.connect().catch((err) => {
      // Forget the failed attempt so the next request tries to connect again.
      clientPromise = undefined;
      globalThis.__lifedropMongo = undefined;
      console.error("[db] connection failed:", err.message);
      throw err;
    });
    globalThis.__lifedropMongo = clientPromise;
  }
  return clientPromise;
}

let indexesReady = false;

export async function getDb() {
  const client = await getClient();
  const db = client.db(env.dbName);
  if (!indexesReady) {
    indexesReady = true;
    await Promise.all([
      db.collection("donationRequests").createIndex({ requesterEmail: 1, createdAt: -1 }),
      db.collection("donationRequests").createIndex({ status: 1, createdAt: -1 }),
      db.collection("fundings").createIndex({ paymentIntentId: 1 }, { unique: true }),
      db.collection("user").createIndex({ bloodGroup: 1, district: 1, upazila: 1 }),
    ]).catch((err) => console.warn("[db] index setup:", err.message));
  }
  return db;
}

// Better Auth owns the "user" collection; the API reads and updates it directly.
export const collections = {
  users: async () => (await getDb()).collection("user"),
  donationRequests: async () => (await getDb()).collection("donationRequests"),
  fundings: async () => (await getDb()).collection("fundings"),
  messages: async () => (await getDb()).collection("contactMessages"),
};
