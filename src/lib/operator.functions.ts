import type { SupabaseClient } from "@supabase/supabase-js";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database, TablesUpdate } from "@/integrations/supabase/types";

import { buildCampusFacts } from "./assistant";
import { draftReply } from "./assistant.server";
import { computePayout } from "./pricing";
import { autoRider, riderProblem } from "./riders";

const text = (max: number) => z.string().trim().max(max);

// Every operator action checks the role with the caller's own client before doing anything.
async function assertOperator(context: { supabase: SupabaseClient<Database>; userId: string }) {
  const { data } = await context.supabase.rpc("has_role", {
    _user_id: context.userId,
    _role: "operator",
  });
  if (data !== true) throw new Error("Operator access required");
}

export const getOperatorData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase } = context;
    const { data: isOperator } = await supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "operator",
    });
    if (isOperator !== true) return null;
    const [universities, demand, points, students, shops, orders, requests, settings, riders] =
      await Promise.all([
        supabase
          .from("universities")
          .select("id, name, campus, city, status, created_at")
          .order("name")
          .order("campus")
          .limit(1000),
        supabase.rpc("university_demand"),
        supabase
          .from("pickup_points")
          .select("id, university_id, name, details")
          .order("name")
          .limit(1000),
        supabase
          .from("student_verifications")
          .select(
            "id, full_name, school_email, matric_number, status, review_note, updated_at, universities(name, campus)",
          )
          .order("updated_at", { ascending: false })
          .limit(300),
        supabase
          .from("shops")
          .select(
            "id, name, description, status, review_note, student_verified, created_at, universities(name, campus), shop_private(phone, identity_ref, payout_bank, payout_account_name, payout_account_number)",
          )
          .order("created_at", { ascending: false })
          .limit(300),
        supabase
          .from("orders")
          .select(
            "id, code, status, fulfilment, pickup_point_name, delivery_address, buyer_name, phone, subtotal, discount, delivery_fee, total, transfer_reference, payment_note, fee_amount, payout_amount, payout_reference, payout_recorded_at, created_at, shop_id, university_id, rider_id, rider_name, rider_phone, shops(name), universities(name, campus), order_items(name, price, quantity)",
          )
          .order("created_at", { ascending: false })
          .order("id")
          .limit(300),
        supabase
          .from("shop_requests")
          .select(
            "id, contact_name, phone, items, brands, budget, status, operator_note, created_at, universities(name, campus)",
          )
          .order("created_at", { ascending: false })
          .limit(200),
        supabase
          .from("marketplace_settings")
          .select("bank_name, account_name, account_number, fee_percent, delivery_fee")
          .eq("id", 1)
          .maybeSingle(),
        supabase
          .from("riders")
          .select("id, university_id, name, phone, company, vehicle_note, is_active")
          .order("name")
          .order("id")
          .limit(500),
      ]);
    const waiting = new Map<string, number>(
      ((demand.data ?? []) as { university_id: string; waiting: number }[]).map((d) => [
        d.university_id,
        Number(d.waiting),
      ]),
    );
    return {
      universities: (universities.data ?? []).map((u) => ({
        ...u,
        waiting: waiting.get(u.id) ?? 0,
      })),
      pickupPoints: points.data ?? [],
      riders: riders.data ?? [],
      students: students.data ?? [],
      shops: (shops.data ?? []).map((s) => ({
        ...s,
        shop_private: Array.isArray(s.shop_private) ? (s.shop_private[0] ?? null) : s.shop_private,
      })),
      orders: orders.data ?? [],
      requests: requests.data ?? [],
      settings: {
        bankName: settings.data?.bank_name ?? "",
        accountName: settings.data?.account_name ?? "",
        accountNumber: settings.data?.account_number ?? "",
        feePercent: Number(settings.data?.fee_percent ?? 0),
        deliveryFee: settings.data?.delivery_fee ?? 0,
      },
    };
  });

export const saveUniversity = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        id: z.string().uuid().nullable(),
        name: text(120).min(3, "Enter the university name"),
        campus: text(80).min(1, "Enter the campus"),
        city: text(80),
        status: z.enum(["live", "waitlist", "pending", "rejected"]),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertOperator(context);
    const row = { name: data.name, campus: data.campus, city: data.city, status: data.status };
    const { error } = data.id
      ? await context.supabase.from("universities").update(row).eq("id", data.id)
      : await context.supabase.from("universities").insert(row);
    if (error)
      throw new Error(
        error.code === "23505"
          ? "That university and campus is already listed"
          : "Could not save the university",
      );
    return { ok: true };
  });

export const savePickupPoint = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        universityId: z.string().uuid(),
        name: text(80).min(2, "Name the pickup point"),
        details: text(200),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertOperator(context);
    const { error } = await context.supabase
      .from("pickup_points")
      .insert({ university_id: data.universityId, name: data.name, details: data.details });
    if (error) throw new Error("Could not add the pickup point");
    return { ok: true };
  });

export const removePickupPoint = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await assertOperator(context);
    const { error } = await context.supabase.from("pickup_points").delete().eq("id", data.id);
    if (error) throw new Error("Could not remove the pickup point");
    return { ok: true };
  });

export const reviewStudent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        id: z.string().uuid(),
        decision: z.enum(["verified", "rejected"]),
        note: text(300),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertOperator(context);
    if (data.decision === "rejected" && !data.note)
      throw new Error("Add a note so the student knows what to fix");
    const { error } = await context.supabase
      .from("student_verifications")
      .update({
        status: data.decision,
        review_note: data.note || null,
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", data.id);
    if (error) throw new Error("Could not save the review");
    return { ok: true };
  });

export const reviewShop = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        id: z.string().uuid(),
        decision: z.enum(["approved", "rejected", "suspended"]),
        note: text(300),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertOperator(context);
    if (data.decision !== "approved" && !data.note)
      throw new Error("Add a note so the seller knows why");
    const { error } = await context.supabase
      .from("shops")
      .update({ status: data.decision, review_note: data.note || null })
      .eq("id", data.id);
    if (error) throw new Error("Could not save the decision");
    return { ok: true };
  });

export const operatorOrderAction = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        orderId: z.string().uuid(),
        action: z.enum(["verify_payment", "reject_payment", "cancel", "complete"]),
        note: text(300),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertOperator(context);
    const { data: order } = await context.supabase
      .from("orders")
      .select("id, status, fulfilment, university_id, rider_id")
      .eq("id", data.orderId)
      .maybeSingle();
    if (!order) throw new Error("Order not found");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const now = new Date().toISOString();
    if (data.action === "cancel") {
      if (order.status === "completed" || order.status === "cancelled")
        throw new Error("This order is already closed");
      const { cancelAndRestock } = await import("./orders.server");
      await cancelAndRestock(supabaseAdmin, order.id, data.note || "Cancelled by KAMPUS KART");
      return { ok: true };
    }
    let update: TablesUpdate<"orders">;
    if (data.action === "verify_payment") {
      if (order.status !== "payment_submitted")
        throw new Error("The buyer hasn't sent transfer details yet");
      update = { status: "paid", payment_verified_at: now, payment_note: null };
      if (!order.rider_id) {
        // A campus with a single active rider gets its delivery orders assigned straight away.
        const { data: riders } = await context.supabase
          .from("riders")
          .select("id, university_id, name, phone, is_active")
          .eq("university_id", order.university_id)
          .eq("is_active", true);
        const rider = autoRider(order, riders ?? []);
        if (rider)
          update = {
            ...update,
            rider_id: rider.id,
            rider_name: rider.name,
            rider_phone: rider.phone,
          };
      }
    } else if (data.action === "reject_payment") {
      if (order.status !== "payment_submitted") throw new Error("There is no transfer to reject");
      if (!data.note) throw new Error("Add a note so the buyer knows what went wrong");
      update = { status: "awaiting_payment", payment_note: data.note };
    } else {
      if (!["paid", "ready", "out_for_delivery"].includes(order.status))
        throw new Error("Only paid orders can be completed");
      update = { status: "completed", completed_at: now };
    }
    const { error } = await supabaseAdmin
      .from("orders")
      .update(update)
      .eq("id", order.id)
      .eq("status", order.status);
    if (error) throw new Error("Could not update the order");
    return { ok: true };
  });

export const recordPayout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        orderId: z.string().uuid(),
        feePercent: z.number().min(0).max(100),
        reference: text(120).min(3, "Enter the transfer reference"),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertOperator(context);
    const { data: order } = await context.supabase
      .from("orders")
      .select("id, status, subtotal, discount, payout_recorded_at")
      .eq("id", data.orderId)
      .maybeSingle();
    if (!order) throw new Error("Order not found");
    if (order.status !== "completed")
      throw new Error("Pay the seller once the order is delivered or picked up");
    if (order.payout_recorded_at) throw new Error("A payout is already recorded for this order");
    const { fee, payout } = computePayout({
      subtotal: order.subtotal,
      discount: order.discount,
      feePercent: data.feePercent,
    });
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("orders")
      .update({
        fee_amount: fee,
        payout_amount: payout,
        payout_reference: data.reference,
        payout_recorded_at: new Date().toISOString(),
      })
      .eq("id", order.id);
    if (error) throw new Error("Could not record the payout");
    return { ok: true };
  });

export const saveSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        bankName: text(60),
        accountName: text(100),
        accountNumber: z.union([
          z.literal(""),
          z
            .string()
            .trim()
            .regex(/^\d{10}$/, "Account number must be 10 digits"),
        ]),
        feePercent: z.number().min(0).max(100),
        deliveryFee: z.number().int().min(0).max(100_000),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertOperator(context);
    const { error } = await context.supabase
      .from("marketplace_settings")
      .update({
        bank_name: data.bankName,
        account_name: data.accountName,
        account_number: data.accountNumber,
        fee_percent: data.feePercent,
        delivery_fee: data.deliveryFee,
        updated_at: new Date().toISOString(),
      })
      .eq("id", 1);
    if (error) throw new Error("Could not save the settings");
    return { ok: true };
  });

export const updateShopRequest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        id: z.string().uuid(),
        status: z.enum(["new", "in_progress", "done", "cancelled"]),
        note: text(500),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertOperator(context);
    const { error } = await context.supabase
      .from("shop_requests")
      .update({ status: data.status, operator_note: data.note || null })
      .eq("id", data.id);
    if (error) throw new Error("Could not update the request");
    return { ok: true };
  });

export const saveRider = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        id: z.string().uuid().nullable(),
        universityId: z.string().uuid("Choose the rider's university"),
        name: text(80).min(2, "Enter the rider's name"),
        phone: text(20).min(7, "Enter the rider's phone number"),
        company: text(80),
        vehicleNote: text(160),
        isActive: z.boolean(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertOperator(context);
    const row = {
      university_id: data.universityId,
      name: data.name,
      phone: data.phone,
      company: data.company,
      vehicle_note: data.vehicleNote,
      is_active: data.isActive,
    };
    const { error } = data.id
      ? await context.supabase.from("riders").update(row).eq("id", data.id)
      : await context.supabase.from("riders").insert(row);
    if (error) throw new Error("Could not save the rider");
    return { ok: true };
  });

export const removeRider = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await assertOperator(context);
    const { error } = await context.supabase.from("riders").delete().eq("id", data.id);
    if (error) throw new Error("Could not remove the rider");
    return { ok: true };
  });

export const assignRider = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ orderId: z.string().uuid(), riderId: z.string().uuid().nullable() }).parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertOperator(context);
    const { data: order } = await context.supabase
      .from("orders")
      .select("id, status, fulfilment, university_id")
      .eq("id", data.orderId)
      .maybeSingle();
    if (!order) throw new Error("Order not found");
    let update: TablesUpdate<"orders"> = { rider_id: null, rider_name: null, rider_phone: null };
    if (data.riderId) {
      const { data: rider } = await context.supabase
        .from("riders")
        .select("id, university_id, name, phone, is_active")
        .eq("id", data.riderId)
        .maybeSingle();
      if (!rider) throw new Error("Rider not found");
      const problem = riderProblem(order, rider);
      if (problem) throw new Error(problem);
      update = { rider_id: rider.id, rider_name: rider.name, rider_phone: rider.phone };
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("orders").update(update).eq("id", order.id);
    if (error) throw new Error("Could not assign the rider");
    return { ok: true };
  });

// Drafts a short WhatsApp reply to a student's question from the campus's own facts.
export const draftStudentReply = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        universityId: z.string().uuid(),
        question: z.string().trim().min(2, "Type the student's question first").max(500),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertOperator(context);
    const { supabase } = context;
    const [campus, points, products, settings] = await Promise.all([
      supabase
        .from("universities")
        .select("name, campus, city, status")
        .eq("id", data.universityId)
        .maybeSingle(),
      supabase
        .from("pickup_points")
        .select("name, details")
        .eq("university_id", data.universityId)
        .eq("is_active", true)
        .order("name")
        .limit(30),
      supabase
        .from("products")
        .select("name, price, unit_note, stock, shops(name, status)")
        .eq("university_id", data.universityId)
        .eq("is_active", true)
        .eq("is_preview", false)
        .order("name")
        .limit(200),
      supabase
        .from("marketplace_settings")
        .select("bank_name, account_number, delivery_fee")
        .eq("id", 1)
        .maybeSingle(),
    ]);
    if (campus.error || points.error || products.error || settings.error) {
      throw new Error("Could not load the campus details");
    }
    if (!campus.data) throw new Error("Choose a campus first");
    const facts = buildCampusFacts({
      campus: campus.data,
      pickupPoints: points.data,
      products: products.data
        .flatMap((p) => {
          const shop = Array.isArray(p.shops) ? p.shops[0] : p.shops;
          if (!shop || shop.status !== "approved") return [];
          return [
            { name: p.name, price: p.price, unitNote: p.unit_note, stock: p.stock, shop: shop.name },
          ];
        })
        .slice(0, 60),
      deliveryFee: settings.data?.delivery_fee ?? 0,
      checkoutOpen: Boolean(settings.data?.bank_name && settings.data.account_number),
    });
    return draftReply(facts, data.question);
  });
