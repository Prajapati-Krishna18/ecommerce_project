import mongoose from "mongoose";

type MongooseCache = {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
};

declare global {
  var mongooseCache: MongooseCache | undefined;
}

const cached: MongooseCache = globalThis.mongooseCache ?? {
  conn: null,
  promise: null,
};

globalThis.mongooseCache = cached;

export async function connectDB(): Promise<typeof mongoose> {
  const mongoUri = process.env.MONGODB_URI?.trim();

  if (!mongoUri || mongoUri === "your_mongodb_connection_string") {
    throw new Error(
      "MONGODB_URI is not configured. Set a valid MongoDB or MongoDB Atlas connection string in .env.local."
    );
  }

  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(mongoUri, {
        bufferCommands: false,
        serverSelectionTimeoutMS: 10000,
      })
      .catch((error: unknown) => {
        cached.promise = null;
        const message =
          error instanceof Error ? error.message : "Unknown MongoDB error";
        throw new Error(`Failed to connect to MongoDB: ${message}`);
      });
  }

  cached.conn = await cached.promise;
  return cached.conn;
}
