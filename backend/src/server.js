import "dotenv/config";
import { createApp } from "./app.js";
import { connectDB } from "./config/db.js";

const PORT = process.env.PORT || 4000;

async function start() {
  if (!process.env.MONGO_URI) {
    console.error("[boot] MONGO_URI is not set. Copy .env.example → .env");
    process.exit(1);
  }
  if (!process.env.JWT_SECRET) {
    console.error("[boot] JWT_SECRET is not set. Copy .env.example → .env");
    process.exit(1);
  }

  await connectDB(process.env.MONGO_URI);

  const app = createApp();
  app.listen(PORT, () => {
    console.log(`[boot] API listening on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error("[boot] failed to start:", err.message);
  process.exit(1);
});
