import mongoose, { type Model, type Types } from "mongoose";

const { Schema, model, models } = mongoose;

export interface ICartVariant {
  color?: string;
  size?: string;
}

export interface ICartItem {
  product: Types.ObjectId;
  quantity: number;
  selectedVariant?: ICartVariant;
}

export interface ICart {
  user: Types.ObjectId;
  products: ICartItem[];
  createdAt: Date;
  updatedAt: Date;
}

const CartVariantSchema = new Schema<ICartVariant>(
  {
    color: { type: String, trim: true },
    size: { type: String, trim: true },
  },
  { _id: false }
);

const CartItemSchema = new Schema<ICartItem>(
  {
    product: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: [true, "Product reference is required"],
    },
    quantity: {
      type: Number,
      required: true,
      min: [1, "Quantity must be at least 1"],
      default: 1,
    },
    selectedVariant: {
      type: CartVariantSchema,
      required: false,
    },
  },
  { _id: true }
);

const CartSchema = new Schema<ICart>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User reference is required"],
      unique: true,
    },
    products: {
      type: [CartItemSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

CartSchema.index({ "products.product": 1 });

const Cart: Model<ICart> =
  (models.Cart as Model<ICart>) || model<ICart>("Cart", CartSchema);

export default Cart;
