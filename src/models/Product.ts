import mongoose, { type Model } from "mongoose";
import {
  PRODUCT_CATEGORIES,
  type ProductCategory,
} from "../lib/product-constants";

export { PRODUCT_CATEGORIES, type ProductCategory };

const { Schema, model, models } = mongoose;

export interface IProduct {
  name: string;
  slug: string;
  description: string;
  shortDescription: string;
  price: number;
  originalPrice: number;
  category: ProductCategory;
  subCategory: string;
  brand: string;
  images: string[];
  stock: number;
  sku: string;
  rating: number;
  numReviews: number;
  featured: boolean;
  isActive: boolean;
  specifications: Record<string, string>;
  createdAt: Date;
  updatedAt: Date;
}

const ProductSchema = new Schema<IProduct>(
  {
    name: {
      type: String,
      required: [true, "Product name is required"],
      trim: true,
      maxlength: [160, "Product name cannot exceed 160 characters"],
    },
    slug: {
      type: String,
      required: [true, "Product slug is required"],
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      required: [true, "Product description is required"],
      trim: true,
    },
    shortDescription: {
      type: String,
      required: [true, "Short description is required"],
      trim: true,
      maxlength: [260, "Short description cannot exceed 260 characters"],
    },
    price: {
      type: Number,
      required: [true, "Product price is required"],
      min: [0, "Price cannot be negative"],
    },
    originalPrice: {
      type: Number,
      required: [true, "Original price is required"],
      min: [0, "Original price cannot be negative"],
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      enum: PRODUCT_CATEGORIES,
    },
    subCategory: {
      type: String,
      required: [true, "Subcategory is required"],
      trim: true,
    },
    brand: {
      type: String,
      required: [true, "Brand is required"],
      trim: true,
    },
    images: {
      type: [String],
      required: [true, "At least one product image is required"],
      validate: {
        validator: (items: string[]) => Array.isArray(items) && items.length > 0,
        message: "At least one product image is required",
      },
    },
    stock: {
      type: Number,
      required: true,
      min: [0, "Stock cannot be negative"],
      default: 0,
    },
    sku: {
      type: String,
      required: [true, "SKU is required"],
      unique: true,
      uppercase: true,
      trim: true,
    },
    rating: {
      type: Number,
      min: 0,
      max: 5,
      default: 0,
    },
    numReviews: {
      type: Number,
      min: 0,
      default: 0,
    },
    featured: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    specifications: {
      type: Map,
      of: String,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

ProductSchema.index({ isActive: 1, featured: -1, createdAt: -1 });
ProductSchema.index({ isActive: 1, price: 1 });
ProductSchema.index({ category: 1, subCategory: 1, isActive: 1 });
ProductSchema.index({ brand: 1, price: 1 });
ProductSchema.index({ featured: 1, createdAt: -1 });
ProductSchema.index({ name: "text", description: "text", brand: "text" });

const Product: Model<IProduct> =
  (models.Product as Model<IProduct>) ||
  model<IProduct>("Product", ProductSchema);

export default Product;
