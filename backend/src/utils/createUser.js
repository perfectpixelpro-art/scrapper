// Create (or update the password of) a user from the terminal.
//
//   node src/utils/createUser.js "<email>" "<password>" "<name>"
//
// Example:
//   node src/utils/createUser.js admin@perfectpixelpro.app 'StrongPass123' "Admin"
//
// Since public signup is disabled, this is how you add accounts.
import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import { User } from "../models/User.js";

const [, , email, password, name] = process.argv;

if (!email || !password) {
  console.error(
    'Usage: node src/utils/createUser.js "<email>" "<password>" "<name>"'
  );
  process.exit(1);
}
if (password.length < 8) {
  console.error("Password must be at least 8 characters.");
  process.exit(1);
}

await connectDB(process.env.MONGO_URI);

const lower = email.toLowerCase();
let user = await User.findOne({ email: lower });

if (user) {
  await user.setPassword(password);
  if (name) user.name = name;
  await user.save();
  console.log(`Updated existing user: ${lower} (password reset)`);
} else {
  user = new User({ email: lower, name: name || lower.split("@")[0] });
  await user.setPassword(password);
  await user.save();
  console.log(`Created user: ${lower}`);
}

await mongoose.connection.close();
process.exit(0);
