import type { SupabaseClient } from "@supabase/supabase-js";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";

import { CATEGORY_IDS, nextSellerStatus } from "./pricing";

const text = (max: number) => z.string().trim().max(max);
const SELLER_VISIBLE = ["paid", "ready", "out_for_delivery", "completed"];

export const getSellerHome = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data: shop } = await supabase
      .from("shops")
      .select("id, name, description, university_id, status, review_note, student_verified")
      .eq("owner_id", userId)
      .maybeSingle();
    if (!shop) return { shop: null, details: null, products: [], orders: [], feePercent: 0 };
    const [details, products, orders, settings] = await Promise.all([
      supabase
        .from("shop_private")
        .select("phone, identity_ref, payout_bank, payout_account_name, payout_account_number")
        .eq("shop_id", shop.id)
        .maybeSingle(),
      supabase
        .from("products")
        .select("id, name, description, category, price, unit_note, image_url, stock, is_active")
        .eq("shop_id", shop.id)
        .order("created_at", { ascending: false })
        .order("id")
        .limit(500),
      supabase
        .from("orders")
        .select(
          "id, code, status, fulfilment, pickup_point_name, delivery_address, buyer_name, phone, subtotal, discount, fee_amount, payout_amount, payout_reference, payout_recorded_at, created_at, rider_name, rider_phone, order_items(id, name, price, quantity)",
        )
        .eq("shop_id", shop.id)
        .in("status", SELLER_VISIBLE)
        .order("created_at", { ascending: false })
        .order("id")
        .limit(200),
      supabase.from("marketplace_settings").select("fee_percent").eq("id", 1).maybeSingle(),
    ]);
    return {
      shop,
      details: details.data,
      products: products.data ?? [],
      orders: orders.data ?? [],
      feePercent: Number(settings.data?.fee_percent ?? 0),
    };
  });

export const applySeller = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        name: text(60).min(2, "Enter your shop name"),
        description: text(300),
        universityId: z.string().uuid("Choose your campus"),
        phone: text(20).min(7, "Enter a phone number"),
        identityRef: text(120).min(
          3,
          "Enter your matric number, NIN or business registration number",
        ),
        payoutBank: text(60).min(2, "Enter your bank"),
        payoutAccountName: text(100).min(2, "Enter the account name"),
        payoutAccountNumber: z
          .string()
          .trim()
          .regex(/^\d{10}$/, "Account number must be 10 digits"),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: uni } = await supabase
      .from("universities")
      .select("status")
      .eq("id", data.universityId)
      .maybeSingle();
    if (uni?.status !== "live")
      throw new Error(
        "You can sell on campuses where we already operate. Join the waitlist for yours.",
      );
    const { data: existing } = await supabase
      .from("shops")
      .select("id, status")
      .eq("owner_id", userId)
      .maybeSingle();
    let shopId: string;
    if (!existing) {
      const { data: created, error } = await supabase
        .from("shops")
        .insert({
          owner_id: userId,
          name: data.name,
          description: data.description,
          university_id: data.universityId,
        })
        .select("id")
        .single();
      if (error) throw new Error("Could not send your application");
      shopId = created.id;
    } else {
      shopId = existing.id;
      if (existing.status === "suspended")
        throw new Error("Your shop is suspended. Contact support.");
      // The caller owns this shop (looked up by their own id above); status changes stay with the operator.
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const update =
        existing.status === "approved"
          ? { description: data.description }
          : {
              name: data.name,
              description: data.description,
              university_id: data.universityId,
              status: "pending",
              review_note: null,
            };
      const { error } = await supabaseAdmin
        .from("shops")
        .update(update)
        .eq("id", shopId)
        .eq("owner_id", userId);
      if (error) throw new Error("Could not update your shop");
    }
    const { error: detailsError } = await supabase.from("shop_private").upsert(
      {
        shop_id: shopId,
        phone: data.phone,
        identity_ref: data.identityRef,
        payout_bank: data.payoutBank,
        payout_account_name: data.payoutAccountName,
        payout_account_number: data.payoutAccountNumber,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "shop_id" },
    );
    if (detailsError) throw new Error("Could not save your seller details");
    return { ok: true };
  });

async function approvedShop(context: { supabase: SupabaseClient<Database>; userId: string }) {
  const { data } = await context.supabase
    .from("shops")
    .select("id, university_id, status")
    .eq("owner_id", context.userId)
    .maybeSingle();
  if (!data || data.status !== "approved") throw new Error("Your shop needs to be approved first");
  return data as { id: string; university_id: string; status: string };
}

export const saveProduct = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        id: z.string().uuid().nullable(),
        name: text(80).min(2, "Enter the product name"),
        description: text(600),
        category: z.enum(CATEGORY_IDS),
        price: z.number().int().min(50, "Price must be at least ₦50").max(5_000_000),
        unitNote: text(60),
        stock: z.number().int().min(0).max(100_000),
        isActive: z.boolean(),
        imageUrl: z.string().max(300).nullable(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const shop = await approvedShop(context);
    if (data.imageUrl && !data.imageUrl.startsWith(`/api/product-image/${shop.id}/`)) {
      throw new Error("Upload the photo again");
    }
    const row = {
      shop_id: shop.id,
      university_id: shop.university_id,
      name: data.name,
      description: data.description,
      category: data.category,
      price: data.price,
      unit_note: data.unitNote,
      stock: data.stock,
      is_active: data.isActive,
      image_url: data.imageUrl,
      is_preview: false,
    };
    const { error } = data.id
      ? await context.supabase.from("products").update(row).eq("id", data.id).eq("shop_id", shop.id)
      : await context.supabase.from("products").insert(row);
    if (error) throw new Error("Could not save the product");
    return { ok: true };
  });

export const deleteProduct = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const shop = await approvedShop(context);
    const { error } = await context.supabase
      .from("products")
      .delete()
      .eq("id", data.id)
      .eq("shop_id", shop.id);
    if (error) throw new Error("Could not remove the product");
    return { ok: true };
  });

const IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export const uploadProductImage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => {
    if (!(d instanceof FormData)) throw new Error("Choose a photo");
    const file = d.get("file");
    if (!(file instanceof File)) throw new Error("Choose a photo");
    if (!IMAGE_TYPES[file.type]) throw new Error("Use a JPG, PNG or WebP photo");
    if (file.size > 3 * 1024 * 1024) throw new Error("Photo must be under 3 MB");
    return { file };
  })
  .handler(async ({ data, context }) => {
    const shop = await approvedShop(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const path = `${shop.id}/${crypto.randomUUID()}.${IMAGE_TYPES[data.file.type]}`;
    const { error } = await supabaseAdmin.storage
      .from("product-images")
      .upload(path, await data.file.arrayBuffer(), { contentType: data.file.type });
    if (error) throw new Error("Could not upload the photo");
    return { url: `/api/product-image/${path}` };
  });

export const sellerUpdateOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        orderId: z.string().uuid(),
        action: z.enum(["ready", "out_for_delivery", "completed"]),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const shop = await approvedShop(context);
    const { data: order } = await context.supabase
      .from("orders")
      .select("id, status, fulfilment")
      .eq("id", data.orderId)
      .eq("shop_id", shop.id)
      .in("status", SELLER_VISIBLE)
      .maybeSingle();
    if (!order) throw new Error("Order not found");
    const next = nextSellerStatus(order.status, order.fulfilment, data.action);
    if (!next) throw new Error("This order can't move to that step yet");
    const now = new Date().toISOString();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("orders")
      .update({
        status: next,
        ...(next === "ready" ? { ready_at: now } : {}),
        ...(next === "completed" ? { completed_at: now } : {}),
      })
      .eq("id", order.id)
      .eq("status", order.status);
    if (error) throw new Error("Could not update the order");
    return { ok: true };
  });
