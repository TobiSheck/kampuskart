import type { SupabaseClient } from "@supabase/supabase-js";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";

import { computeTotals } from "./pricing";

const text = (max: number) => z.string().trim().max(max);

export const placeOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        items: z
          .array(
            z.object({ productId: z.string().uuid(), quantity: z.number().int().min(1).max(50) }),
          )
          .min(1)
          .max(40),
        fulfilment: z.enum(["pickup", "delivery"]),
        pickupPointId: z.string().uuid().nullable(),
        deliveryAddress: text(300),
        buyerName: text(80).min(2, "Enter your name"),
        phone: text(20).min(7, "Enter a phone number"),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const ids = [...new Set(data.items.map((i) => i.productId))];
    const [products, verification, settings] = await Promise.all([
      supabase
        .from("products")
        .select(
          "id, name, category, price, stock, is_active, is_preview, shop_id, university_id, shops(status, owner_id)",
        )
        .in("id", ids),
      supabase.from("student_verifications").select("status").eq("user_id", userId).maybeSingle(),
      supabase
        .from("marketplace_settings")
        .select("bank_name, account_number, delivery_fee")
        .eq("id", 1)
        .maybeSingle(),
    ]);
    if (!settings.data?.bank_name || !settings.data.account_number) {
      throw new Error("Payments are not open yet. Please check back soon.");
    }
    const byId = new Map((products.data ?? []).map((p) => [p.id, p]));
    const lines = data.items.map((item) => {
      const p = byId.get(item.productId);
      if (
        !p ||
        !p.is_active ||
        p.is_preview ||
        !p.shop_id ||
        !p.university_id ||
        p.shops?.status !== "approved"
      ) {
        throw new Error("An item in your cart is no longer available. Remove it and try again.");
      }
      if (p.shops.owner_id === userId) throw new Error("You can't order from your own shop");
      if (p.stock < item.quantity) throw new Error(`Only ${p.stock} left of ${p.name}`);
      return {
        product: p,
        shopId: p.shop_id,
        universityId: p.university_id,
        quantity: item.quantity,
      };
    });
    const universityId = lines[0]!.universityId;
    if (lines.some((l) => l.universityId !== universityId)) {
      throw new Error("Your cart has items from more than one campus. Order one campus at a time.");
    }

    let pickupName: string | null = null;
    if (data.fulfilment === "pickup") {
      if (!data.pickupPointId) throw new Error("Choose a pickup point");
      const { data: point } = await supabase
        .from("pickup_points")
        .select("name, university_id, is_active")
        .eq("id", data.pickupPointId)
        .maybeSingle();
      if (!point || !point.is_active || point.university_id !== universityId)
        throw new Error("Choose a pickup point on this campus");
      pickupName = point.name;
    } else if (data.deliveryAddress.length < 5) {
      throw new Error("Tell us your hostel or hall and room for delivery");
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const now = new Date();
    const verified = verification.data?.status === "verified";
    const shops = [...new Set(lines.map((l) => l.shopId))];
    const taken: { id: string; quantity: number }[] = [];
    const created: string[] = [];

    const undo = async () => {
      await Promise.all(
        taken.map((t) => supabaseAdmin.rpc("restore_stock", { _product: t.id, _qty: t.quantity })),
      );
      if (created.length) await supabaseAdmin.from("orders").delete().in("id", created);
    };

    try {
      for (const shopId of shops) {
        const shopLines = lines.filter((l) => l.shopId === shopId);
        const totals = computeTotals({
          lines: shopLines.map((l) => ({
            price: l.product.price,
            quantity: l.quantity,
            category: l.product.category,
          })),
          verifiedStudent: verified,
          now,
          fulfilment: data.fulfilment,
          deliveryFee: settings.data.delivery_fee,
        });
        for (const l of shopLines) {
          const { data: ok } = await supabaseAdmin.rpc("decrement_stock", {
            _product: l.product.id,
            _qty: l.quantity,
          });
          if (!ok) throw new Error(`${l.product.name} just sold out`);
          taken.push({ id: l.product.id, quantity: l.quantity });
        }
        const { data: order, error } = await supabaseAdmin
          .from("orders")
          .insert({
            buyer_id: userId,
            buyer_name: data.buyerName,
            phone: data.phone,
            shop_id: shopId,
            university_id: universityId,
            fulfilment: data.fulfilment,
            pickup_point_id: data.fulfilment === "pickup" ? data.pickupPointId : null,
            pickup_point_name: pickupName,
            delivery_address: data.fulfilment === "delivery" ? data.deliveryAddress : null,
            subtotal: totals.subtotal,
            discount: totals.discount,
            delivery_fee: totals.deliveryFee,
            total: totals.total,
          })
          .select("id")
          .single();
        if (error) throw new Error("Could not place your order");
        created.push(order.id);
        const { error: itemsError } = await supabaseAdmin.from("order_items").insert(
          shopLines.map((l) => ({
            order_id: order.id,
            product_id: l.product.id,
            name: l.product.name,
            category: l.product.category,
            price: l.product.price,
            quantity: l.quantity,
          })),
        );
        if (itemsError) throw new Error("Could not place your order");
      }
    } catch (error) {
      await undo();
      throw error;
    }
    await supabase.from("profiles").upsert(
      {
        user_id: userId,
        display_name: data.buyerName,
        phone: data.phone,
        university_id: universityId,
        updated_at: now.toISOString(),
      },
      { onConflict: "user_id" },
    );
    return { orders: created.length };
  });

export const listMyOrders = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data, error } = await supabase
      .from("orders")
      .select(
        "id, code, status, fulfilment, pickup_point_name, delivery_address, subtotal, discount, delivery_fee, total, transfer_reference, payment_note, cancelled_reason, created_at, rider_name, rider_phone, shops(name), order_items(id, product_id, name, price, quantity, reviews(rating, comment))",
      )
      .eq("buyer_id", userId)
      .order("created_at", { ascending: false })
      .order("id")
      .limit(100);
    if (error) throw new Error("Could not load your orders");
    return data.map((o) => ({
      id: o.id,
      code: o.code,
      status: o.status,
      fulfilment: o.fulfilment as "pickup" | "delivery",
      pickupPointName: o.pickup_point_name,
      deliveryAddress: o.delivery_address,
      subtotal: o.subtotal,
      discount: o.discount,
      deliveryFee: o.delivery_fee,
      total: o.total,
      transferReference: o.transfer_reference,
      paymentNote: o.payment_note,
      cancelledReason: o.cancelled_reason,
      riderName: o.rider_name,
      riderPhone: o.rider_phone,
      createdAt: o.created_at,
      shopName: o.shops?.name ?? "Campus shop",
      items: o.order_items.map((i) => {
        const review = Array.isArray(i.reviews) ? i.reviews[0] : i.reviews;
        return {
          id: i.id,
          productId: i.product_id,
          name: i.name,
          price: i.price,
          quantity: i.quantity,
          review: review ? { rating: review.rating, comment: review.comment } : null,
        };
      }),
    }));
  });

async function ownOrder(
  context: { supabase: SupabaseClient<Database>; userId: string },
  orderId: string,
) {
  const { data } = await context.supabase
    .from("orders")
    .select("id, status, buyer_id")
    .eq("id", orderId)
    .eq("buyer_id", context.userId)
    .maybeSingle();
  if (!data) throw new Error("Order not found");
  return data as { id: string; status: string; buyer_id: string };
}

export const submitPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        orderId: z.string().uuid(),
        reference: text(120).min(3, "Enter the transfer reference or sender name"),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const order = await ownOrder(context, data.orderId);
    if (order.status !== "awaiting_payment" && order.status !== "payment_submitted") {
      throw new Error("This order no longer needs a transfer");
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("orders")
      .update({
        status: "payment_submitted",
        transfer_reference: data.reference,
        payment_note: null,
        payment_submitted_at: new Date().toISOString(),
      })
      .eq("id", order.id);
    if (error) throw new Error("Could not save your transfer details");
    return { ok: true };
  });

export const cancelOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ orderId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const order = await ownOrder(context, data.orderId);
    if (order.status !== "awaiting_payment")
      throw new Error("Only orders that haven't been paid can be cancelled here");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { cancelAndRestock } = await import("./orders.server");
    await cancelAndRestock(supabaseAdmin, order.id, "Cancelled by buyer");
    return { ok: true };
  });

export const confirmReceived = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ orderId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const order = await ownOrder(context, data.orderId);
    if (order.status !== "ready" && order.status !== "out_for_delivery") {
      throw new Error("You can confirm once the order is ready or on its way");
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("orders")
      .update({ status: "completed", completed_at: new Date().toISOString() })
      .eq("id", order.id);
    if (error) throw new Error("Could not update the order");
    return { ok: true };
  });

export const leaveReview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        orderItemId: z.string().uuid(),
        rating: z.number().int().min(1).max(5),
        comment: text(600),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    // Reviews come only from the buyer of a completed order.
    const { data: item } = await supabase
      .from("order_items")
      .select("id, product_id, orders(buyer_id, status, shop_id, buyer_name)")
      .eq("id", data.orderItemId)
      .maybeSingle();
    const order = item?.orders;
    if (!item || !order || order.buyer_id !== userId) throw new Error("Order not found");
    if (order.status !== "completed") throw new Error("You can review once the order is completed");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("reviews").upsert(
      {
        order_item_id: item.id,
        product_id: item.product_id,
        shop_id: order.shop_id,
        buyer_id: userId,
        buyer_name: order.buyer_name.split(" ")[0] || "Student",
        rating: data.rating,
        comment: data.comment,
      },
      { onConflict: "order_item_id" },
    );
    if (error) throw new Error("Could not save your review");
    return { ok: true };
  });
