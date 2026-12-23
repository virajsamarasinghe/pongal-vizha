import { MongoClient, GridFSBucket, type Db } from "mongodb";

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB || "pongal_vizha";

type Cached = { client: MongoClient | null; promise: Promise<MongoClient> | null };

// Reuse the connection across hot reloads in development.
const globalForMongo = globalThis as unknown as { _mongo?: Cached };
const cached: Cached = globalForMongo._mongo ?? { client: null, promise: null };
globalForMongo._mongo = cached;

export async function getDb(): Promise<Db> {
  if (!uri) {
    throw new Error("MONGODB_URI is not set. Copy .env.example to .env.local and fill it in.");
  }
  if (!cached.promise) {
    cached.promise = new MongoClient(uri).connect().catch((err) => {
      cached.promise = null;
      throw err;
    });
  }
  cached.client = await cached.promise;
  return cached.client.db(dbName);
}

/** GridFS bucket that stores uploaded videos and background music. */
export async function getMediaBucket(): Promise<GridFSBucket> {
  const db = await getDb();
  return new GridFSBucket(db, { bucketName: "media" });
}
