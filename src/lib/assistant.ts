import { naira, STUDENT_PROMO } from "./pricing";

export type CampusFactsInput = {
  campus: { name: string; campus: string; city: string; status: string };
  pickupPoints: { name: string; details: string }[];
  products: { name: string; price: number; unitNote: string; stock: number; shop: string }[];
  deliveryFee: number;
  checkoutOpen: boolean;
};

export const COMMON_QUESTIONS = [
  "How much is delivery?",
  "How do I pay?",
  "Where do I collect my order?",
  "How long does delivery take?",
  "Can I pay cash on delivery?",
  "Is KAMPUS KART real? Will I get my money back if it fails?",
  "How do I sell on KAMPUS KART?",
] as const;

// Everything the reply helper is allowed to know. Bank account details, buyers and
// seller private details are deliberately not part of the input.
export function buildCampusFacts(input: CampusFactsInput): string {
  const { campus } = input;
  const place = [campus.name, campus.campus, campus.city].filter(Boolean).join(", ");
  const open = campus.status === "live";
  const lines = [
    `Campus: ${place}.`,
    open
      ? "Campus status: open for buying and selling."
      : "Campus status: not open yet. Students can join the waitlist on the site.",
    input.checkoutOpen
      ? "Checkout: open."
      : "Checkout: not open yet. Orders cannot be placed until KAMPUS KART announces opening.",
    "Payment: prepaid bank transfer only, made to KAMPUS KART at checkout with the order code as reference. No cash on delivery. Never pay the seller or the rider directly.",
    "After the transfer is confirmed, the seller prepares the order. If an order is cancelled before it is prepared, the transfer is refunded.",
    `Delivery: on-campus delivery by the campus dispatch rider costs ${naira(input.deliveryFee)} per order. Pickup is free.`,
    input.pickupPoints.length > 0
      ? `Pickup points: ${input.pickupPoints
          .map((p) => (p.details ? `${p.name} (${p.details})` : p.name))
          .join("; ")}.`
      : "Pickup points: none set yet.",
    `Student offer: verified students get ${STUDENT_PROMO.percent}% off frozen foods from 1 to 31 January 2027.`,
    "Selling: anyone on an open campus can apply from the Sell page; each shop is approved by KAMPUS KART before it can list products. Sellers are paid daily.",
    "Delivery time: not fixed; it depends on the seller and the rider.",
  ];
  if (input.products.length === 0) {
    lines.push("Products: none listed on this campus yet.");
  } else {
    lines.push("Products on sale:");
    for (const p of input.products) {
      const unit = p.unitNote ? ` ${p.unitNote}` : "";
      lines.push(
        `- ${p.name}, ${naira(p.price)}${unit}, from ${p.shop}, ${p.stock > 0 ? "in stock" : "sold out"}`,
      );
    }
  }
  return lines.join("\n");
}
