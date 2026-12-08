import mongoose, { type Model, type Types } from "mongoose";

const { Schema, model, models } = mongoose;

export const REVENUE_ENTRY_TYPES = ["SALE", "REFUND", "ADJUSTMENT"] as const;
export type RevenueEntryType = (typeof REVENUE_ENTRY_TYPES)[number];

export interface IRevenueEntry {
  order: Types.ObjectId;
  amount: number;
  type: RevenueEntryType;
  description: string;
  createdAt: Date;
  updatedAt: Date;
}

const RevenueEntrySchema = new Schema<IRevenueEntry>(
  {
    order: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      required: [true, "Order reference is required"],
    },
    amount: {
      type: Number,
      required: [true, "Amount is required"],
    },
    type: {
      type: String,
      enum: REVENUE_ENTRY_TYPES,
      required: [true, "Revenue entry type is required"],
      default: "SALE",
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
      maxlength: [300, "Description cannot exceed 300 characters"],
    },
  },
  {
    timestamps: true,
  }
);

RevenueEntrySchema.index({ order: 1 });
RevenueEntrySchema.index({ type: 1, createdAt: -1 });
RevenueEntrySchema.index(
  { order: 1, type: 1 },
  {
    unique: true,
    partialFilterExpression: { type: { $in: ["SALE", "REFUND"] } },
  }
);

const RevenueEntry: Model<IRevenueEntry> =
  (models.RevenueEntry as Model<IRevenueEntry>) ||
  model<IRevenueEntry>("RevenueEntry", RevenueEntrySchema);

export default RevenueEntry;
