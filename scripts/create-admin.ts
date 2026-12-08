import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDB } from "../src/lib/mongodb";
import User from "../src/models/User";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;

  const content = fs.readFileSync(envPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;

    const eqIndex = line.indexOf("=");
    if (eqIndex === -1) continue;

    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    if (key && !(key in process.env)) {
      process.env[key] = value;
    }
  }
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_POLICY = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

async function setupAdminUser() {
  loadEnvLocal();

  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase() ?? "";
  const password = process.env.ADMIN_PASSWORD ?? "";
  const name = process.env.ADMIN_NAME?.trim() || "NOVA Administrator";

  if (!email || !EMAIL_PATTERN.test(email)) {
    console.error(
      "Missing or invalid ADMIN_EMAIL environment variable. Set ADMIN_EMAIL and ADMIN_PASSWORD before running create-admin."
    );
    process.exit(1);
  }

  if (!password || !PASSWORD_POLICY.test(password)) {
    console.error(
      "ADMIN_PASSWORD must be at least 8 characters and include at least one letter and one number."
    );
    process.exit(1);
  }

  let exitCode = 0;

  try {
    await connectDB();

    const hashedPassword = await bcrypt.hash(password, 12);
    const existing = await User.findOne({ email });

    if (existing) {
      existing.name = name;
      existing.password = hashedPassword;
      existing.role = "ADMIN";
      existing.isActive = true;
      await existing.save();
      console.log(`Updated existing account to ADMIN role for ${email}.`);
    } else {
      await User.create({
        name,
        email,
        password: hashedPassword,
        role: "ADMIN",
        provider: "credentials",
        isActive: true,
      });
      console.log(`Created new ADMIN account for ${email}.`);
    }
  } catch (error) {
    exitCode = 1;
    const message =
      error instanceof Error ? error.message : "Unknown error setting up admin";
    console.error(`Admin setup failed: ${message}`);
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
    process.exit(exitCode);
  }
}

void setupAdminUser();
