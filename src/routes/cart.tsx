import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Minus, Plus, Trash2 } from "lucide-react";
import { useState } from "react";

import { campusLabel, useCampus } from "@/components/campus-picker";
import { Field, selectClass } from "@/components/form";
import { ProductImage } from "@/components/product-card";
import { Empty, Page, PageTitle, SignInPrompt } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAction } from "@/hooks/use-action";
import { useMe } from "@/hooks/use-me";
import { placeOrder } from "@/lib/orders.functions";
import { computeTotals, naira } from "@/lib/pricing";
import { catalogQuery } from "@/lib/queries";
import { useCart } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/cart")({
  head: () => ({
    meta: [
      { title: "Your cart – KAMPUS KART" },
      {
        name: "description",
        content: "Review your cart, choose campus pickup or delivery and place your order.",
      },
      { property: "og:title", content: "Your cart – KAMPUS KART" },
      {
        property: "og:description",
        content: "Choose campus pickup or on-campus delivery and place your order.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Cart,
});

function Cart() {
  const cart = useCart();
  const navigate = useNavigate();
  const { session, me, meLoading } = useMe();
  const { universities } = useCampus();
  const universityId = cart.items[0]?.universityId ?? null;
  const university = universities.find((u) => u.id === universityId);
  const catalog = useQuery({ ...catalogQuery(universityId), enabled: universityId !== null });
  const points = catalog.data?.pickupPoints ?? [];

  const [fulfilment, setFulfilment] = useState<"pickup" | "delivery">("pickup");
  const [pointInput, setPointInput] = useState<string | null>(null);
  const [address, setAddress] = useState("");
  const [nameInput, setNameInput] = useState<string | null>(null);
  const [phoneInput, setPhoneInput] = useState<string | null>(null);
  const name = nameInput ?? me?.profile?.displayName ?? session?.user.name ?? "";
  const phone = phoneInput ?? me?.profile?.phone ?? "";
  const pointId = pointInput ?? points[0]?.id ?? "";

  const verified = me?.verification?.status === "verified";
  const totals = computeTotals({
    lines: cart.items,
    verifiedStudent: verified,
    now: new Date(),
    fulfilment,
    deliveryFee: me?.payment.deliveryFee ?? 0,
  });

  const order = useAction(useServerFn(placeOrder), {
    success: "Order placed. Send your transfer to confirm it.",
    keys: [["orders"], ["catalog"], ["me"]],
    onDone: () => {
      cart.clear();
      void navigate({ to: "/orders" });
    },
  });

  if (cart.items.length === 0) {
    return (
      <Page>
        <PageTitle title="Your cart" />
        <Empty title="Your cart is empty">
          <p>Add live products from the shops on your campus and they'll show up here.</p>
          <Button asChild className="mt-4">
            <Link to="/" hash="products">
              Shop campus picks
            </Link>
          </Button>
        </Empty>
      </Page>
    );
  }

  return (
    <Page>
      <PageTitle
        title="Your cart"
        {...(university ? { intro: `Ordering at ${campusLabel(university)}` } : {})}
      />
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
        <ul className="grid content-start gap-3">
          {cart.items.map((item) => (
            <li
              key={item.productId}
              className="grid grid-cols-[5rem_minmax(0,1fr)] gap-3 rounded-xl border bg-card p-3 sm:grid-cols-[5rem_minmax(0,1fr)_auto] sm:items-center"
            >
              <ProductImage
                src={item.imageUrl}
                alt=""
                category={item.category}
                className="rounded-md"
              />
              <div className="min-w-0">
                <Link
                  to="/product/$id"
                  params={{ id: item.productId }}
                  className="line-clamp-2 font-display font-semibold hover:text-primary"
                >
                  {item.name}
                </Link>
                <p className="truncate text-xs text-muted-foreground">{item.vendor}</p>
                <p className="mt-1 font-semibold">{naira(item.price * item.quantity)}</p>
              </div>
              <div className="col-span-2 flex items-center gap-1 sm:col-span-1">
                <Button
                  size="icon"
                  variant="outline"
                  aria-label={`One less ${item.name}`}
                  onClick={() => cart.setQuantity(item.productId, item.quantity - 1)}
                >
                  <Minus />
                </Button>
                <span className="w-8 text-center font-semibold" aria-label="Quantity">
                  {item.quantity}
                </span>
                <Button
                  size="icon"
                  variant="outline"
                  aria-label={`One more ${item.name}`}
                  disabled={item.quantity >= item.stock}
                  onClick={() => cart.setQuantity(item.productId, item.quantity + 1)}
                >
                  <Plus />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label={`Remove ${item.name}`}
                  onClick={() => cart.setQuantity(item.productId, 0)}
                >
                  <Trash2 />
                </Button>
              </div>
            </li>
          ))}
        </ul>

        <aside className="grid content-start gap-4">
          {!session ? (
            <SignInPrompt title="Sign in to check out">
              Your cart is kept on this device. Sign in or create an account to place the order.
            </SignInPrompt>
          ) : (
            <form
              className="grid gap-4 rounded-xl border bg-card p-4"
              onSubmit={(e) => {
                e.preventDefault();
                order.mutate({
                  items: cart.items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
                  fulfilment,
                  pickupPointId: fulfilment === "pickup" ? pointId || null : null,
                  deliveryAddress: fulfilment === "delivery" ? address : "",
                  buyerName: name,
                  phone,
                });
              }}
            >
              <h2 className="text-lg font-semibold">How do you want it?</h2>
              <div
                role="radiogroup"
                aria-label="Pickup or delivery"
                className="grid grid-cols-2 gap-2"
              >
                {(["pickup", "delivery"] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    role="radio"
                    aria-checked={fulfilment === f}
                    onClick={() => setFulfilment(f)}
                    className={cn(
                      "rounded-md border px-3 py-2 text-left text-sm font-semibold",
                      fulfilment === f && "border-primary bg-accent",
                    )}
                  >
                    {f === "pickup" ? "Campus pickup" : "Deliver to me"}
                    <span className="block text-xs font-normal text-muted-foreground">
                      {f === "pickup"
                        ? "Free"
                        : `On campus · ${naira(me?.payment.deliveryFee ?? 0)}`}
                    </span>
                  </button>
                ))}
              </div>
              {fulfilment === "pickup" ? (
                points.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    {catalog.isPending
                      ? "Loading pickup points…"
                      : "No pickup point is set up on this campus yet. Choose delivery instead."}
                  </p>
                ) : (
                  <Field label="Pickup point">
                    <select
                      className={selectClass}
                      value={pointId}
                      onChange={(e) => setPointInput(e.target.value)}
                    >
                      {points.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                          {p.details ? ` – ${p.details}` : ""}
                        </option>
                      ))}
                    </select>
                  </Field>
                )
              ) : (
                <Field label="Hostel or hall, and room">
                  <Textarea
                    required
                    minLength={5}
                    maxLength={300}
                    rows={2}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="e.g. Moremi Hall, Block B, Room 214"
                  />
                </Field>
              )}
              <Field label="Your name">
                <Input
                  required
                  minLength={2}
                  maxLength={80}
                  value={name}
                  onChange={(e) => setNameInput(e.target.value)}
                />
              </Field>
              <Field label="Phone number">
                <Input
                  required
                  type="tel"
                  minLength={7}
                  maxLength={20}
                  value={phone}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  placeholder="0801 234 5678"
                />
              </Field>

              <dl className="grid gap-1 border-t pt-3 text-sm">
                <div className="flex justify-between">
                  <dt>Items</dt>
                  <dd>{naira(totals.subtotal)}</dd>
                </div>
                {totals.discount > 0 && (
                  <div className="flex justify-between text-success">
                    <dt>Student discount</dt>
                    <dd>−{naira(totals.discount)}</dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt>{fulfilment === "pickup" ? "Pickup" : "Delivery"}</dt>
                  <dd>{totals.deliveryFee ? naira(totals.deliveryFee) : "Free"}</dd>
                </div>
                <div className="flex justify-between pt-1 font-display text-lg font-bold">
                  <dt>Total</dt>
                  <dd>{naira(totals.total)}</dd>
                </div>
              </dl>

              {me && !me.payment.ready ? (
                <p
                  role="status"
                  className="rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground"
                >
                  Checkout isn't open yet: our bank details for transfers are still being set up.
                  Your cart is saved on this device.
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  You pay by bank transfer. After placing the order you'll see our account details
                  and send us your transfer reference. The shop starts once we've confirmed it.
                </p>
              )}
              <Button
                type="submit"
                size="lg"
                disabled={order.isPending || meLoading || !me?.payment.ready}
              >
                {order.isPending ? "Placing order…" : `Place order · ${naira(totals.total)}`}
              </Button>
            </form>
          )}
        </aside>
      </div>
    </Page>
  );
}
