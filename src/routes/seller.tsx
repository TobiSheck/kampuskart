import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Bike, Check, ImagePlus, Pencil, Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";

import { campusLabel } from "@/components/campus-picker";
import { Field, selectClass, StatusPill, when } from "@/components/form";
import { ProductImage } from "@/components/product-card";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useAction } from "@/hooks/use-action";
import { useMe } from "@/hooks/use-me";
import {
  CATEGORIES,
  categoryOf,
  computePayout,
  naira,
  statusLabel,
  type CategoryId,
} from "@/lib/pricing";
import { universitiesQuery } from "@/lib/queries";
import {
  applySeller,
  deleteProduct,
  getSellerHome,
  saveProduct,
  sellerUpdateOrder,
  uploadProductImage,
} from "@/lib/seller.functions";
import { useCampusId } from "@/lib/store";

export const Route = createFileRoute("/seller")({
  head: () => ({
    meta: [
      { title: "Sell on KAMPUS KART – KAMPUS KART" },
      {
        name: "description",
        content:
          "Open a campus shop on KAMPUS KART: apply, list your products and handle paid orders from students.",
      },
      { property: "og:title", content: "Sell on KAMPUS KART – KAMPUS KART" },
      {
        property: "og:description",
        content: "Apply to sell on your campus, list products and handle paid student orders.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SellerPage,
});

const SELLER_KEY = ["seller"];
type SellerHome = Awaited<ReturnType<typeof getSellerHome>>;
type Shop = NonNullable<SellerHome["shop"]>;
type Product = SellerHome["products"][number];
type Order = SellerHome["orders"][number];

function SellerPage() {
  const { session, sessionPending } = useMe();
  const fetchHome = useServerFn(getSellerHome);
  const query = useQuery({
    queryKey: [...SELLER_KEY, session?.user.id ?? null],
    queryFn: () => fetchHome(),
    enabled: !!session,
  });
  return (
    <Page className="max-w-4xl">
      <PageTitle
        eyebrow="Seller area"
        title="Sell on KAMPUS KART"
        intro="Students pay KAMPUS KART first, so every order you see is already paid for. You're paid after it is delivered or picked up."
      />
      {sessionPending ? (
        <LoadingBlock />
      ) : !session ? (
        <SignInPrompt title="Sign in to sell">
          The account you shop with is the same one you sell with. Sign in to apply for a shop.
        </SignInPrompt>
      ) : query.isPending ? (
        <LoadingBlock label="Loading your shop…" />
      ) : query.isError ? (
        <LoadFailed onRetry={() => void query.refetch()} />
      ) : !query.data.shop ? (
        <Application home={query.data} />
      ) : query.data.shop.status === "approved" ? (
        <Dashboard home={query.data} shop={query.data.shop} />
      ) : (
        <ReviewState home={query.data} shop={query.data.shop} />
      )}
    </Page>
  );
}

function ReviewState({ home, shop }: { home: SellerHome; shop: Shop }) {
  if (shop.status === "suspended") {
    return (
      <div className="grid gap-2 rounded-xl border border-destructive/30 bg-card p-5">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-display text-lg font-semibold">{shop.name}</h2>
          <StatusPill tone="bad">Suspended</StatusPill>
        </div>
        <p className="text-sm text-muted-foreground">
          Your shop is suspended, so your products are hidden and you can't take orders.
        </p>
        {shop.review_note && <p className="text-sm">Reason: {shop.review_note}</p>}
      </div>
    );
  }
  const rejected = shop.status === "rejected";
  return (
    <div className="grid gap-6">
      <div className="grid gap-2 rounded-xl border bg-card p-5">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-display text-lg font-semibold">{shop.name}</h2>
          <StatusPill tone={rejected ? "bad" : "wait"}>
            {rejected ? "Not approved" : "Under review"}
          </StatusPill>
        </div>
        <p className="text-sm text-muted-foreground">
          {rejected
            ? "Your application wasn't approved. Fix what the note says and send it again."
            : "We're checking your details. You can list products as soon as your shop is approved."}
        </p>
        {shop.review_note && <p className="text-sm">Note: {shop.review_note}</p>}
      </div>
      <Application home={home} />
    </div>
  );
}

function Application({ home }: { home: SellerHome }) {
  const { me } = useMe();
  const [campusId] = useCampusId();
  const universities = useQuery(universitiesQuery);
  const live = (universities.data ?? []).filter((u) => u.status === "live");
  const apply = useAction(useServerFn(applySeller), {
    success: "Application sent. We'll review it shortly.",
    keys: [SELLER_KEY, ["me"]],
  });
  const shop = home.shop;
  const details = home.details;
  const preferred = shop?.university_id ?? me?.profile?.universityId ?? campusId ?? "";
  const startCampus = live.some((u) => u.id === preferred) ? preferred : "";

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const value = (name: string) => String(form.get(name) ?? "");
    apply.mutate({
      name: value("name"),
      description: value("description"),
      universityId: value("universityId"),
      phone: value("phone"),
      identityRef: value("identityRef"),
      payoutBank: value("payoutBank"),
      payoutAccountName: value("payoutAccountName"),
      payoutAccountNumber: value("payoutAccountNumber"),
    });
  }

  return (
    <form
      key={`${shop?.id ?? "new"}-${live.length}`}
      className="grid gap-4 rounded-xl border bg-card p-4 sm:p-5"
      onSubmit={submit}
    >
      <div>
        <h2 className="font-display text-lg font-semibold">
          {shop ? "Update your application" : "Apply to open a shop"}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Only you and the KAMPUS KART team see your contact, identity and payout details.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Shop name">
          <Input
            name="name"
            required
            minLength={2}
            maxLength={60}
            defaultValue={shop?.name ?? ""}
          />
        </Field>
        <Field
          label="Campus"
          hint={
            universities.isError
              ? "The campus list could not be loaded. Reload the page."
              : "You can sell on campuses where we already operate."
          }
        >
          <select className={selectClass} name="universityId" required defaultValue={startCampus}>
            <option value="">Choose your campus</option>
            {live.map((u) => (
              <option key={u.id} value={u.id}>
                {campusLabel(u)}
              </option>
            ))}
          </select>
        </Field>
        <Field label="What you sell" className="sm:col-span-2">
          <Textarea
            name="description"
            rows={2}
            maxLength={300}
            defaultValue={shop?.description ?? ""}
            placeholder="For example: frozen chicken, fish and turkey, packed to order."
          />
        </Field>
        <Field label="Phone number">
          <Input
            name="phone"
            type="tel"
            required
            minLength={7}
            maxLength={20}
            defaultValue={details?.phone ?? ""}
          />
        </Field>
        <Field label="Identity or business reference" hint="Matric number, NIN or CAC number.">
          <Input
            name="identityRef"
            required
            minLength={3}
            maxLength={120}
            defaultValue={details?.identity_ref ?? ""}
          />
        </Field>
        <Field label="Payout bank">
          <Input
            name="payoutBank"
            required
            minLength={2}
            maxLength={60}
            defaultValue={details?.payout_bank ?? ""}
          />
        </Field>
        <Field label="Account name">
          <Input
            name="payoutAccountName"
            required
            minLength={2}
            maxLength={100}
            defaultValue={details?.payout_account_name ?? ""}
          />
        </Field>
        <Field label="Account number" hint="10 digits.">
          <Input
            name="payoutAccountNumber"
            required
            inputMode="numeric"
            pattern="\d{10}"
            maxLength={10}
            defaultValue={details?.payout_account_number ?? ""}
          />
        </Field>
      </div>
      <div>
        <Button type="submit" disabled={apply.isPending}>
          {apply.isPending ? "Sending…" : shop ? "Send again" : "Send application"}
        </Button>
      </div>
    </form>
  );
}

function Dashboard({ home, shop }: { home: SellerHome; shop: Shop }) {
  const active = home.orders.filter((o) => o.status !== "completed");
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center gap-2 rounded-xl border bg-card p-4">
        <h2 className="font-display text-lg font-semibold">{shop.name}</h2>
        <StatusPill tone="good">Approved</StatusPill>
        {shop.student_verified && <StatusPill tone="plain">Verified student seller</StatusPill>}
      </div>
      <Tabs defaultValue="orders">
        <TabsList>
          <TabsTrigger value="orders">Orders ({active.length})</TabsTrigger>
          <TabsTrigger value="products">Products ({home.products.length})</TabsTrigger>
          <TabsTrigger value="earnings">Earnings</TabsTrigger>
        </TabsList>
        <TabsContent value="orders" className="mt-4">
          <Orders orders={active} />
        </TabsContent>
        <TabsContent value="products" className="mt-4">
          <Products products={home.products} />
        </TabsContent>
        <TabsContent value="earnings" className="mt-4">
          <Earnings home={home} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function nextStep(
  order: Order,
): { action: "ready" | "out_for_delivery" | "completed"; label: string } | null {
  if (order.status === "paid") return { action: "ready", label: "Mark as ready" };
  if (order.status === "ready")
    return order.fulfilment === "delivery"
      ? { action: "out_for_delivery", label: "Handed to rider" }
      : { action: "completed", label: "Picked up" };
  if (order.status === "out_for_delivery") return { action: "completed", label: "Delivered" };
  return null;
}

function Orders({ orders }: { orders: Order[] }) {
  const update = useAction(useServerFn(sellerUpdateOrder), {
    success: "Order updated",
    keys: [SELLER_KEY],
  });
  if (orders.length === 0)
    return (
      <Empty title="No orders to prepare">
        <p>Paid orders appear here once KAMPUS KART has confirmed the student's payment.</p>
      </Empty>
    );
  return (
    <ul className="grid gap-3">
      {orders.map((order) => {
        const step = nextStep(order);
        const delivery = order.fulfilment === "delivery";
        return (
          <li key={order.id} className="grid gap-3 rounded-xl border bg-card p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="font-semibold">Order {order.code}</h3>
                <p className="text-xs text-muted-foreground">{when(order.created_at)}</p>
              </div>
              <StatusPill tone="wait">{statusLabel(order.status, order.fulfilment)}</StatusPill>
            </div>
            <ul className="grid gap-1 text-sm">
              {order.order_items.map((item) => (
                <li key={item.id} className="flex justify-between gap-3">
                  <span>
                    {item.quantity} × {item.name}
                  </span>
                  <span className="text-muted-foreground">{naira(item.price * item.quantity)}</span>
                </li>
              ))}
            </ul>
            <div className="grid gap-1 border-t pt-3 text-sm">
              <p>
                <span className="text-muted-foreground">Buyer:</span> {order.buyer_name} ·{" "}
                {order.phone}
              </p>
              <p>
                <span className="text-muted-foreground">
                  {delivery ? "Deliver to:" : "Pickup point:"}
                </span>{" "}
                {delivery ? order.delivery_address : order.pickup_point_name}
              </p>
              {delivery && (
                <p className="flex items-center gap-1.5">
                  <Bike className="size-4 shrink-0 text-primary" />
                  {order.rider_name
                    ? `Rider: ${order.rider_name} · ${order.rider_phone ?? ""}`
                    : "A rider will be assigned by KAMPUS KART"}
                </p>
              )}
            </div>
            {step && (
              <div>
                <Button
                  size="sm"
                  disabled={update.isPending}
                  onClick={() => update.mutate({ orderId: order.id, action: step.action })}
                >
                  <Check /> {step.label}
                </Button>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function productInput(product: Product, changes: { isActive?: boolean; stock?: number }) {
  return {
    id: product.id,
    name: product.name,
    description: product.description,
    category: product.category as CategoryId,
    price: product.price,
    unitNote: product.unit_note,
    stock: changes.stock ?? product.stock,
    isActive: changes.isActive ?? product.is_active,
    imageUrl: product.image_url,
  };
}

function Products({ products }: { products: Product[] }) {
  const [editing, setEditing] = useState<Product | "new" | null>(null);
  const save = useAction(useServerFn(saveProduct), {
    success: "Product updated",
    keys: [SELLER_KEY, ["catalog"]],
  });
  const remove = useAction(useServerFn(deleteProduct), {
    success: "Product removed",
    keys: [SELLER_KEY, ["catalog"]],
  });
  return (
    <div className="grid gap-4">
      {editing ? (
        <ProductForm
          key={editing === "new" ? "new" : editing.id}
          product={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
        />
      ) : (
        <div>
          <Button onClick={() => setEditing("new")}>
            <Plus /> Add a product
          </Button>
        </div>
      )}
      {products.length === 0 ? (
        <Empty title="No products yet">
          <p>Add your first product so students on your campus can order it.</p>
        </Empty>
      ) : (
        <ul className="grid gap-3">
          {products.map((product) => {
            const soldOut = product.stock === 0;
            return (
              <li
                key={product.id}
                className="grid grid-cols-[5rem_minmax(0,1fr)] gap-3 rounded-xl border bg-card p-3"
              >
                <ProductImage
                  src={product.image_url}
                  alt={product.name}
                  category={product.category}
                  className="rounded-lg text-2xl"
                />
                <div className="grid min-w-0 gap-2">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{product.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {naira(product.price)}
                        {product.unit_note ? ` · ${product.unit_note}` : ""} ·{" "}
                        {categoryOf(product.category)?.label ?? product.category}
                      </p>
                    </div>
                    <StatusPill tone={!product.is_active ? "plain" : soldOut ? "bad" : "good"}>
                      {!product.is_active
                        ? "Hidden"
                        : soldOut
                          ? "Sold out"
                          : `${product.stock} in stock`}
                    </StatusPill>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" variant="outline" onClick={() => setEditing(product)}>
                      <Pencil /> Edit
                    </Button>
                    {!soldOut && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={save.isPending}
                        onClick={() => save.mutate(productInput(product, { stock: 0 }))}
                      >
                        Mark sold out
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={save.isPending}
                      onClick={() =>
                        save.mutate(productInput(product, { isActive: !product.is_active }))
                      }
                    >
                      {product.is_active ? "Hide" : "Show"}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-destructive"
                      aria-label={`Remove ${product.name}`}
                      disabled={remove.isPending}
                      onClick={() => {
                        if (window.confirm(`Remove ${product.name}?`))
                          remove.mutate({ id: product.id });
                      }}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function ProductForm({ product, onClose }: { product: Product | null; onClose: () => void }) {
  const [imageUrl, setImageUrl] = useState<string | null>(product?.image_url ?? null);
  const upload = useAction(useServerFn(uploadProductImage), {
    onDone: (result) => setImageUrl(result.url),
  });
  const save = useAction(useServerFn(saveProduct), {
    success: product ? "Product saved" : "Product added",
    keys: [SELLER_KEY, ["catalog"]],
    onDone: onClose,
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const value = (name: string) => String(form.get(name) ?? "");
    save.mutate({
      id: product?.id ?? null,
      name: value("name"),
      description: value("description"),
      category: value("category") as CategoryId,
      price: Math.round(Number(value("price"))),
      unitNote: value("unitNote"),
      stock: Math.round(Number(value("stock"))),
      isActive: form.get("isActive") === "on",
      imageUrl,
    });
  }

  return (
    <form className="grid gap-4 rounded-xl border bg-card p-4 sm:p-5" onSubmit={submit}>
      <h3 className="font-display text-lg font-semibold">
        {product ? "Edit product" : "Add a product"}
      </h3>
      <div className="grid grid-cols-[6rem_minmax(0,1fr)] items-center gap-3">
        <ProductImage
          src={imageUrl}
          alt=""
          category={product?.category ?? "groceries"}
          className="rounded-lg text-3xl"
        />
        <div className="grid gap-1.5">
          <label className="inline-flex w-fit cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm font-medium hover:bg-secondary">
            <ImagePlus className="size-4" />
            {upload.isPending ? "Uploading…" : imageUrl ? "Change photo" : "Add a photo"}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              disabled={upload.isPending}
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                const body = new FormData();
                body.set("file", file);
                upload.mutate(body);
                event.target.value = "";
              }}
            />
          </label>
          <p className="text-xs text-muted-foreground">JPG, PNG or WebP, under 3 MB.</p>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Product name">
          <Input
            name="name"
            required
            minLength={2}
            maxLength={80}
            defaultValue={product?.name ?? ""}
          />
        </Field>
        <Field label="Category">
          <select
            className={selectClass}
            name="category"
            defaultValue={product?.category ?? CATEGORIES[0].id}
          >
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Price (₦)">
          <Input
            name="price"
            type="number"
            inputMode="numeric"
            required
            min={50}
            step={1}
            defaultValue={product?.price ?? ""}
          />
        </Field>
        <Field label="Size or unit" hint="For example: 1 kg pack, per plate.">
          <Input name="unitNote" maxLength={60} defaultValue={product?.unit_note ?? ""} />
        </Field>
        <Field label="How many you have">
          <Input
            name="stock"
            type="number"
            inputMode="numeric"
            required
            min={0}
            step={1}
            defaultValue={product?.stock ?? 1}
          />
        </Field>
        <Field label="Description" className="sm:col-span-2">
          <Textarea
            name="description"
            rows={3}
            maxLength={600}
            defaultValue={product?.description ?? ""}
          />
        </Field>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          name="isActive"
          className="size-4 accent-primary"
          defaultChecked={product?.is_active ?? true}
        />
        Show in the shop
      </label>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={save.isPending || upload.isPending}>
          {save.isPending ? "Saving…" : product ? "Save product" : "Add product"}
        </Button>
        <Button type="button" variant="ghost" onClick={onClose}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

function Earnings({ home }: { home: SellerHome }) {
  const completed = home.orders.filter((o) => o.status === "completed");
  const paid = completed.filter((o) => o.payout_recorded_at);
  const waiting = completed.filter((o) => !o.payout_recorded_at);
  const paidTotal = paid.reduce((sum, o) => sum + (o.payout_amount ?? 0), 0);
  const waitingTotal = waiting.reduce(
    (sum, o) =>
      sum +
      computePayout({ subtotal: o.subtotal, discount: o.discount, feePercent: home.feePercent })
        .payout,
    0,
  );
  const cards = [
    { label: "Completed orders", value: String(completed.length) },
    { label: "Paid to you", value: naira(paidTotal) },
    { label: "Waiting to be paid", value: naira(waitingTotal) },
  ];
  return (
    <div className="grid gap-4">
      <div className="grid gap-3 sm:grid-cols-3">
        {cards.map((card) => (
          <div key={card.label} className="rounded-xl border bg-card p-4">
            <p className="text-xs font-medium text-muted-foreground">{card.label}</p>
            <p className="mt-2 font-display text-2xl font-bold tabular-nums">{card.value}</p>
          </div>
        ))}
      </div>
      <p className="text-sm text-muted-foreground">
        KAMPUS KART keeps a {home.feePercent}% marketplace fee on the goods and pays you the rest by
        bank transfer after each order is delivered or picked up. Delivery fees go to the rider.
      </p>
      {completed.length === 0 ? (
        <Empty title="No completed orders yet" />
      ) : (
        <ul className="grid gap-2">
          {completed.map((order) => (
            <li
              key={order.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-card p-3 text-sm"
            >
              <div>
                <p className="font-semibold">Order {order.code}</p>
                <p className="text-xs text-muted-foreground">
                  {order.payout_recorded_at
                    ? `Paid ${when(order.payout_recorded_at)} · ref ${order.payout_reference ?? ""}`
                    : "Payout on the way"}
                </p>
              </div>
              <span className="font-semibold tabular-nums">
                {naira(
                  order.payout_amount ??
                    computePayout({
                      subtotal: order.subtotal,
                      discount: order.discount,
                      feePercent: home.feePercent,
                    }).payout,
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
