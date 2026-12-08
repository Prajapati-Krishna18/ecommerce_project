export const FREE_SHIPPING_THRESHOLD = 2000;
export const STANDARD_SHIPPING_FEE = 99;

export type PricedItem = {
  price: number;
  quantity: number;
};

export type CartTotals = {
  subtotal: number;
  shipping: number;
  total: number;
  totalQuantity: number;
  amountToFreeShipping: number;
};

export function calculateCartTotals(items: PricedItem[]): CartTotals {
  const subtotal = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);
  const shipping =
    subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD
      ? 0
      : STANDARD_SHIPPING_FEE;
  const total = subtotal + shipping;
  const amountToFreeShipping =
    subtotal > 0 && subtotal < FREE_SHIPPING_THRESHOLD
      ? FREE_SHIPPING_THRESHOLD - subtotal
      : 0;

  return {
    subtotal,
    shipping,
    total,
    totalQuantity,
    amountToFreeShipping,
  };
}
