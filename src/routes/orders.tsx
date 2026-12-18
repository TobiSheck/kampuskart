import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Check, Star } from "lucide-react";
import { useState } from "react";

import { Field, StatusPill, when } from "@/components/form";
import {
  Empty,
  LoadFailed,
  LoadingBlock,
  Page,
  PageTitle,
  SignInPrompt,
} from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAction } from "@/hooks/use-action";
import { useMe } from "@/hooks/use-me";
import {
  cancelOrder,
  confirmReceived,
  leaveReview,
  listMyOrders,
  submitPayment,
} from "@/lib/orders.functions";
import { naira, orderSteps, statusLabel } from "@/lib/pricing";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/orders")({
  head: () => ({
    meta: [
      { title: "My orders – KAMPUS KART" },
      {
        name: "description",
        content:
          "Follow your KAMPUS KART orders from transfer to pickup or delivery, and review what you bought.",
      },
      { property: "og:title", content: "My orders – KAMPUS KART" },
      {
        property: "og:description",
        content: "Follow your orders from transfer to pickup or delivery.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Orders,
});

type Order = Awaited<ReturnType<typeof listMyOrders>>[number];
const KEYS = [["orders"]];

function Steps({ order }: { order: Order }) {
  const steps = orderSteps(order.fulfilment);
  const current = steps.findIndex((s) => s.status === order.status);
  return (
    <ol className="flex gap-1" aria-label="Order progress">
      {steps.map((s, i) => (
        <li
          key={s.status}
          className="min-w-0 flex-1"
          aria-current={i === current ? "step" : undefined}
        >
          <div className={cn("h-1.5 rounded-full", i <= current ? "bg-success" : "bg-secondary")} />
          <p
            className={cn(
              "mt-1 truncate text-[0.68rem]",
              i <= current ? "font-semibold text-foreground" : "text-muted-foreground",
            )}
          >
            {s.label}
          </p>
        </li>
      ))}
    </ol>
  );
}

function ReviewForm({ item }: { item: Order["items"][number] }) {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(item.review?.rating ?? 5);
  const [comment, setComment] = useState(item.review?.comment ?? "");
  const review = useAction(useServerFn(leaveReview), {
    success: "Thanks for your review",
    keys: [...KEYS, ["product"], ["catalog"]],
    onDone: () => setOpen(false),
  });
  if (!open) {
    return (
      <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
        <Star /> {item.review ? "Edit review" : "Review"}
      </Button>
    );
  }
  return (
    <form
      className="col-span-full grid gap-2 rounded-md bg-secondary p-3"
      onSubmit={(e) => {
        e.preventDefault();
        review.mutate({ orderItemId: item.id, rating, comment });
      }}
    >
      <div role="radiogroup" aria-label={`Rating for ${item.name}`} className="flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={rating === n}
            aria-label={`${n} star${n > 1 ? "s" : ""}`}
            onClick={() => setRating(n)}
          >
            <Star
              className={cn(
                "size-6",
                n <= rating ? "fill-primary text-primary" : "text-muted-foreground",
              )}
            />
          </button>
        ))}
      </div>
      <Textarea
        aria-label="Your review"
        rows={2}
        maxLength={600}
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="How was it?"
        className="bg-card"
      />
      <div className="flex gap-2">
        <Button size="sm" type="submit" disabled={review.isPending}>
          Save review
        </Button>
        <Button size="sm" type="button" variant="ghost" onClick={() => setOpen(false)}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

function OrderCard({ order }: { order: Order }) {
  const { me } = useMe();
  const [reference, setReference] = useState(order.transferReference ?? "");
  const pay = useAction(useServerFn(submitPayment), {
    success: "Thanks. We'll check your transfer and confirm the order.",
    keys: KEYS,
  });
  const cancel = useAction(useServerFn(cancelOrder), { success: "Order cancelled", keys: KEYS });
  const received = useAction(useServerFn(confirmReceived), {
    success: "Enjoy! You can now review what you bought.",
    keys: KEYS,
  });
  const cancelled = order.status === "cancelled";
  const needsTransfer = order.status === "awaiting_payment" || order.status === "payment_submitted";
  return (
    <li className="grid gap-4 rounded-xl border bg-card p-4">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <p className="font-display font-semibold">
            Order {order.code} · {order.shopName}
          </p>
          <p className="text-xs text-muted-foreground">
            {when(order.createdAt)} ·{" "}
            {order.fulfilment === "pickup"
              ? `Pickup at ${order.pickupPointName ?? "campus pickup point"}`
              : `Delivery to ${order.deliveryAddress ?? "your hostel"}`}
          </p>
        </div>
        <StatusPill tone={cancelled ? "bad" : order.status === "completed" ? "good" : "wait"}>
          {statusLabel(order.status, order.fulfilment)}
        </StatusPill>
      </div>

      {!cancelled && <Steps order={order} />}
      {cancelled && order.cancelledReason && (
        <p className="text-sm text-muted-foreground">{order.cancelledReason}</p>
      )}

      <ul className="grid gap-2 text-sm">
        {order.items.map((item) => (
          <li
            key={item.id}
            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2"
          >
            <span className="min-w-0">
              <span className="font-medium">{item.quantity} × </span>
              {item.productId ? (
                <Link
                  to="/product/$id"
                  params={{ id: item.productId }}
                  className="hover:text-primary"
                >
                  {item.name}
                </Link>
              ) : (
                item.name
              )}
              <span className="text-muted-foreground"> · {naira(item.price * item.quantity)}</span>
              {item.review && (
                <span className="ml-2 inline-flex items-center gap-0.5 text-xs text-muted-foreground">
                  <Star className="size-3 fill-primary text-primary" /> {item.review.rating}
                </span>
              )}
            </span>
            {order.status === "completed" && <ReviewForm item={item} />}
          </li>
        ))}
      </ul>

      <p className="flex flex-wrap justify-between gap-x-4 border-t pt-3 text-sm">
        <span className="text-muted-foreground">
          Items {naira(order.subtotal)}
          {order.discount > 0 && ` · student discount −${naira(order.discount)}`}
          {order.deliveryFee > 0 && ` · delivery ${naira(order.deliveryFee)}`}
        </span>
        <span className="font-display text-base font-bold">Total {naira(order.total)}</span>
      </p>

      {needsTransfer && (
        <div className="grid gap-3 rounded-md bg-secondary p-3">
          {order.paymentNote && (
            <p role="alert" className="text-sm font-medium text-destructive">
              We couldn't confirm your transfer: {order.paymentNote}
            </p>
          )}
          <div className="text-sm">
            <p className="font-semibold">Transfer {naira(order.total)} to:</p>
            {me?.payment.ready ? (
              <p>
                {me.payment.bankName} · {me.payment.accountNumber}
                <br />
                {me.payment.accountName}
              </p>
            ) : (
              <p className="text-muted-foreground">Our bank details aren't available right now.</p>
            )}
            <p className="mt-1 text-xs text-muted-foreground">
              Put the order code {order.code} in the transfer note.
            </p>
          </div>
          <form
            className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end"
            onSubmit={(e) => {
              e.preventDefault();
              pay.mutate({ orderId: order.id, reference });
            }}
          >
            <Field label="Transfer reference or sender name">
              <Input
                required
                minLength={3}
                maxLength={120}
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                className="bg-card"
              />
            </Field>
            <Button type="submit" disabled={pay.isPending}>
              {order.status === "payment_submitted" ? "Update reference" : "I've sent the transfer"}
            </Button>
          </form>
          {order.status === "payment_submitted" && (
            <p className="text-xs text-muted-foreground">
              We check transfers by hand. The shop starts on your order as soon as it's confirmed.
            </p>
          )}
        </div>
      )}

      {order.fulfilment === "delivery" &&
        order.riderName &&
        ["paid", "ready", "out_for_delivery"].includes(order.status) && (
          <p className="rounded-lg bg-secondary px-3 py-2 text-sm">
            Your rider: <strong>{order.riderName}</strong>
            {order.riderPhone && (
              <>
                {" · "}
                <a className="underline" href={`tel:${order.riderPhone}`}>
                  {order.riderPhone}
                </a>
              </>
            )}
          </p>
        )}

      <div className="flex flex-wrap gap-2">
        {order.status === "awaiting_payment" && (
          <Button
            variant="outline"
            size="sm"
            disabled={cancel.isPending}
            onClick={() => cancel.mutate({ orderId: order.id })}
          >
            Cancel order
          </Button>
        )}
        {(order.status === "ready" || order.status === "out_for_delivery") && (
          <Button
            disabled={received.isPending}
            onClick={() => received.mutate({ orderId: order.id })}
          >
            <Check /> I've received it
          </Button>
        )}
      </div>
    </li>
  );
}

function Orders() {
  const { session, sessionPending } = useMe();
  const load = useServerFn(listMyOrders);
  const orders = useQuery({
    queryKey: ["orders", session?.user.id ?? null],
    queryFn: () => load(),
    enabled: !!session,
  });
  return (
    <Page className="max-w-3xl">
      <PageTitle title="My orders" intro="Follow each order from transfer to pickup or delivery." />
      {!session ? (
        sessionPending ? (
          <LoadingBlock />
        ) : (
          <SignInPrompt title="Sign in to see your orders">
            Your orders, transfer details and reviews live in your account.
          </SignInPrompt>
        )
      ) : orders.isPending ? (
        <LoadingBlock label="Loading your orders…" />
      ) : orders.isError ? (
        <LoadFailed onRetry={() => void orders.refetch()} />
      ) : orders.data.length === 0 ? (
        <Empty title="No orders yet">
          <p>When you place an order it shows up here with its status.</p>
          <Button asChild className="mt-4">
            <Link to="/" hash="products">
              Shop campus picks
            </Link>
          </Button>
        </Empty>
      ) : (
        <ul className="grid gap-4">
          {orders.data.map((o) => (
            <OrderCard key={o.id} order={o} />
          ))}
        </ul>
      )}
    </Page>
  );
}
