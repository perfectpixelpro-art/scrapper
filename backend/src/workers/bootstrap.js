import "dotenv/config";
import { connectDB } from "../config/db.js";

// Shared startup for every worker process: load env + connect Mongo
// (workers read/write the same collections as the API).
export async function bootstrap() {
  if (!process.env.MONGO_URI) {
    console.error("[worker] MONGO_URI is not set");
    process.exit(1);
  }
  await connectDB(process.env.MONGO_URI);
}
