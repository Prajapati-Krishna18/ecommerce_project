import mongoose, { type Model, type Types } from "mongoose";
import {
  ORDER_STATUSES,
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
  type OrderStatus,
  type PaymentMethod,
  type PaymentStatus,
} from "../lib/order-status";

const { Schema, model, models } = mongoose;

export interface IOrderItem {
  product: Types.ObjectId;
  productName: string;
  productImage: string;
  price: number;
  quantity: number;
  selectedVariant?: {
    color?: string;
    size?: string;
  };
}

export interface IShippingAddress {
  fullName: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export type OrderStatusActor = "CUSTOMER" | "ADMIN" | "SYSTEM";

export interface IOrderStatusHistoryEntry {
  status: OrderStatus;
  note?: string;
  actor: OrderStatusActor;
  updatedBy?: Types.ObjectId;
  changedAt: Date;
}

export interface IOrder {
  user: Types.ObjectId;
  orderNumber?: string;
  customerEmail?: string;
  items: IOrderItem[];
  shippingAddress: IShippingAddress;
  deliveryInstructions?: string;
  subtotal: number;
  shippingCharge: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  idempotencyKey?: string;
  statusReason?: string;
  deliveredAt?: Date;
  statusHistory?: IOrderStatusHistoryEntry[];
  createdAt: Date;
  updatedAt: Date;
}

const OrderItemSchema = new Schema<IOrderItem>(
  {
    product: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: [true, "Product reference is required"],
    },
    productName: {
      type: String,
      required: [true, "Product name snapshot is required"],
      trim: true,
    },
    productImage: {
      type: String,
      required: [true, "Product image snapshot is required"],
      trim: true,
    },
    price: {
      type: Number,
      required: [true, "Price snapshot is required"],
      min: [0, "Price cannot be negative"],
    },
    quantity: {
      type: Number,
      required: [true, "Quantity is required"],
      min: [1, "Quantity must be at least 1"],
    },
    selectedVariant: {
      type: {
        color: { type: String, trim: true },
        size: { type: String, trim: true },
      },
      _id: false,
      required: false,
    },
  },
  { _id: true }
);

const ShippingAddressSchema = new Schema<IShippingAddress>(
  {
    fullName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    street: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    postalCode: { type: String, required: true, trim: true },
    country: { type: String, required: true, trim: true, default: "India" },
  },
  { _id: false }
);

const OrderStatusHistorySchema = new Schema<IOrderStatusHistoryEntry>(
  {
    status: {
      type: String,
      enum: ORDER_STATUSES,
      required: true,
    },
    note: {
      type: String,
      trim: true,
      maxlength: 300,
    },
    actor: {
      type: String,
      enum: ["CUSTOMER", "ADMIN", "SYSTEM"],
      default: "SYSTEM",
      required: true,
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: false,
    },
    changedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  { _id: false }
);

const OrderSchema = new Schema<IOrder>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User reference is required"],
    },
    orderNumber: {
      type: String,
      trim: true,
    },
    customerEmail: {
      type: String,
      trim: true,
      lowercase: true,
    },
    items: {
      type: [OrderItemSchema],
      required: true,
      validate: {
        validator: (items: IOrderItem[]) =>
          Array.isArray(items) && items.length > 0,
        message: "Order must contain at least one item",
      },
    },
    shippingAddress: {
      type: ShippingAddressSchema,
      required: [true, "Shipping address is required"],
    },
    deliveryInstructions: {
      type: String,
      trim: true,
      maxlength: [300, "Delivery instructions cannot exceed 300 characters"],
    },
    subtotal: {
      type: Number,
      required: true,
      min: [0, "Subtotal cannot be negative"],
    },
    shippingCharge: {
      type: Number,
      required: true,
      min: [0, "Shipping charge cannot be negative"],
      default: 0,
    },
    total: {
      type: Number,
      required: true,
      min: [0, "Total cannot be negative"],
    },
    paymentMethod: {
      type: String,
      enum: PAYMENT_METHODS,
      default: "COD",
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: "PENDING",
      required: true,
    },
    orderStatus: {
      type: String,
      enum: ORDER_STATUSES,
      default: "PENDING",
      required: true,
    },
    idempotencyKey: {
      type: String,
      trim: true,
    },
    statusReason: {
      type: String,
      trim: true,
      maxlength: [300, "Reason cannot exceed 300 characters"],
    },
    deliveredAt: {
      type: Date,
      required: false,
    },
    statusHistory: {
      type: [OrderStatusHistorySchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

OrderSchema.index({ orderNumber: 1 }, { unique: true, sparse: true });
OrderSchema.index(
  { user: 1, idempotencyKey: 1 },
  {
    unique: true,
    partialFilterExpression: { idempotencyKey: { $type: "string" } },
  }
);
OrderSchema.index({ user: 1, createdAt: -1 });
OrderSchema.index({ orderStatus: 1, createdAt: -1 });

const Order: Model<IOrder> =
  (models.Order as Model<IOrder>) || model<IOrder>("Order", OrderSchema);

export default Order;
