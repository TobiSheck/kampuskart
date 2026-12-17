export const CATEGORIES = [
  { id: "groceries", label: "Groceries", emoji: "🥬" },
  { id: "cooked-meals", label: "Cooked meals", emoji: "🍛" },
  { id: "fresh-produce", label: "Fresh produce", emoji: "🍅" },
  { id: "personal-care", label: "Personal care", emoji: "🧴" },
  { id: "frozen-foods", label: "Frozen foods", emoji: "🧊" },
  { id: "snacks-drinks", label: "Snacks & drinks", emoji: "🥤" },
  { id: "household", label: "Household", emoji: "🧺" },
] as const;

export type CategoryId = (typeof CATEGORIES)[number]["id"];
export const CATEGORY_IDS = CATEGORIES.map((c) => c.id) as [CategoryId, ...CategoryId[]];

export function categoryOf(id: string) {
  return CATEGORIES.find((c) => c.id === id);
}

export function naira(amount: number): string {
  return `₦${Math.round(amount).toLocaleString("en-NG")}`;
}

// 10% student discount on frozen foods for verified students, 1–31 January 2027 (Nigeria time).
export const STUDENT_PROMO = {
  category: "frozen-foods" as CategoryId,
  percent: 10,
  startsAt: new Date("2027-01-01T00:00:00+01:00"),
  endsAt: new Date("2027-02-01T00:00:00+01:00"),
};

export function promoIsActive(now: Date): boolean {
  return now >= STUDENT_PROMO.startsAt && now < STUDENT_PROMO.endsAt;
}

export type PricedLine = { price: number; quantity: number; category: string };

export function computeTotals(input: {
  lines: PricedLine[];
  verifiedStudent: boolean;
  now: Date;
  fulfilment: "pickup" | "delivery";
  deliveryFee: number;
}) {
  const subtotal = input.lines.reduce((sum, l) => sum + l.price * l.quantity, 0);
  const promoBase =
    input.verifiedStudent && promoIsActive(input.now)
      ? input.lines
          .filter((l) => l.category === STUDENT_PROMO.category)
          .reduce((sum, l) => sum + l.price * l.quantity, 0)
      : 0;
  const discount = Math.round((promoBase * STUDENT_PROMO.percent) / 100);
  const deliveryFee = input.fulfilment === "delivery" ? input.deliveryFee : 0;
  return { subtotal, discount, deliveryFee, total: subtotal - discount + deliveryFee };
}

// The seller is paid for the goods (after any discount) minus the marketplace fee.
export function computePayout(input: { subtotal: number; discount: number; feePercent: number }) {
  const goods = input.subtotal - input.discount;
  const fee = Math.round((goods * input.feePercent) / 100);
  return { fee, payout: goods - fee };
}

export type OrderStatus =
  | "awaiting_payment"
  | "payment_submitted"
  | "paid"
  | "ready"
  | "out_for_delivery"
  | "completed"
  | "cancelled";

export function orderSteps(
  fulfilment: "pickup" | "delivery",
): { status: OrderStatus; label: string }[] {
  return fulfilment === "delivery"
    ? [
        { status: "awaiting_payment", label: "Order placed" },
        { status: "payment_submitted", label: "Transfer sent" },
        { status: "paid", label: "Paid" },
        { status: "ready", label: "Ready" },
        { status: "out_for_delivery", label: "On the way" },
        { status: "completed", label: "Delivered" },
      ]
    : [
        { status: "awaiting_payment", label: "Order placed" },
        { status: "payment_submitted", label: "Transfer sent" },
        { status: "paid", label: "Paid" },
        { status: "ready", label: "Ready for pickup" },
        { status: "completed", label: "Picked up" },
      ];
}

export function statusLabel(status: string, fulfilment: string): string {
  switch (status) {
    case "awaiting_payment":
      return "Waiting for your transfer";
    case "payment_submitted":
      return "Transfer being checked";
    case "paid":
      return "Paid · being prepared";
    case "ready":
      return fulfilment === "delivery" ? "Ready · waiting for rider" : "Ready for pickup";
    case "out_for_delivery":
      return "On the way";
    case "completed":
      return fulfilment === "delivery" ? "Delivered" : "Picked up";
    case "cancelled":
      return "Cancelled";
    default:
      return status;
  }
}

// Sellers move an order forward only along these steps.
export function nextSellerStatus(
  current: string,
  fulfilment: string,
  action: "ready" | "out_for_delivery" | "completed",
): OrderStatus | null {
  if (action === "ready") return current === "paid" ? "ready" : null;
  if (action === "out_for_delivery")
    return current === "ready" && fulfilment === "delivery" ? "out_for_delivery" : null;
  if (current === "out_for_delivery") return "completed";
  if (current === "ready" && fulfilment === "pickup") return "completed";
  return null;
}
