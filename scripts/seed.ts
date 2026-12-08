import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import { connectDB } from "../src/lib/mongodb";
import Product, { type ProductCategory } from "../src/models/Product";
import { products as catalogProducts } from "../src/lib/data/products";

function loadEnvLocal() {
  if (process.env.MONGODB_URI) return;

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

function buildSku(category: ProductCategory, id: string): string {
  const prefixMap: Record<ProductCategory, string> = {
    Electronics: "ELEC",
    Fashion: "FASH",
    "Home & Living": "HOME",
    Accessories: "ACCS",
  };
  return `NOVA-${prefixMap[category]}-${id.padStart(3, "0")}`;
}

async function seedDatabase() {
  loadEnvLocal();

  let exitCode = 0;

  try {
    console.log("Connecting to MongoDB...");
    await connectDB();
    console.log("Connected to MongoDB.");

    // Idempotent upsert keyed by slug; preserves live stock, rating, and numReviews on existing items,
    // and never touches users, orders, carts, reviews, notifications, or contact inquiries.
    const operations = catalogProducts.map((item) => ({
      updateOne: {
        filter: { slug: item.slug },
        update: {
          $set: {
            name: item.name,
            slug: item.slug,
            description: item.description,
            shortDescription:
              item.description.length > 160
                ? `${item.description.slice(0, 157)}...`
                : item.description,
            price: item.price,
            originalPrice: item.oldPrice,
            category: item.category,
            subCategory: item.subCategory,
            brand: item.brand,
            images: item.images,
            sku: buildSku(item.category, item.id),
            featured: item.featured,
            specifications: {
              Colors: item.colors.join(", "),
              Options: item.sizes.join(", "),
              Highlights: item.features.join(" | "),
            },
          },
          $setOnInsert: {
            stock: item.stock,
            rating: 0,
            numReviews: 0,
            isActive: true,
          },
        },
        upsert: true,
      },
    }));

    const result = await Product.bulkWrite(operations, { ordered: false });
    const totalCount = await Product.countDocuments();

    console.log(
      `Seed completed successfully: ${result.upsertedCount} inserted, ${result.modifiedCount} updated (${totalCount} total products in collection).`
    );
  } catch (error) {
    exitCode = 1;
    const message =
      error instanceof Error ? error.message : "Unknown error during seeding";
    console.error(`Seed failed: ${message}`);
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
      console.log("MongoDB connection closed.");
    }
    process.exit(exitCode);
  }
}

void seedDatabase();
