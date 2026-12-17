import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const text = (max: number) => z.string().trim().max(max);

export const getMe = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const [profile, verification, operator, shop, waitlist, saved, requested, settings] =
      await Promise.all([
        supabase
          .from("profiles")
          .select("display_name, phone, university_id")
          .eq("user_id", userId)
          .maybeSingle(),
        supabase
          .from("student_verifications")
          .select("status, full_name, university_id, school_email, matric_number, review_note")
          .eq("user_id", userId)
          .maybeSingle(),
        supabase.rpc("has_role", { _user_id: userId, _role: "operator" }),
        supabase.from("shops").select("id, name, status").eq("owner_id", userId).maybeSingle(),
        supabase.from("university_waitlist").select("university_id").eq("user_id", userId),
        supabase.from("saved_items").select("product_id").eq("user_id", userId).limit(500),
        supabase
          .from("universities")
          .select("id, name, campus, city, status")
          .eq("requested_by", userId)
          .eq("status", "pending"),
        supabase
          .from("marketplace_settings")
          .select("bank_name, account_name, account_number, delivery_fee")
          .eq("id", 1)
          .maybeSingle(),
      ]);
    const s = settings.data;
    return {
      userId,
      profile: profile.data
        ? {
            displayName: profile.data.display_name ?? "",
            phone: profile.data.phone ?? "",
            universityId: profile.data.university_id,
          }
        : null,
      verification: verification.data
        ? {
            status: verification.data.status,
            fullName: verification.data.full_name,
            universityId: verification.data.university_id,
            schoolEmail: verification.data.school_email,
            matricNumber: verification.data.matric_number,
            reviewNote: verification.data.review_note,
          }
        : null,
      isOperator: operator.data === true,
      shop: shop.data,
      waitlistIds: (waitlist.data ?? []).map((w) => w.university_id),
      savedIds: (saved.data ?? []).map((w) => w.product_id),
      requestedUniversities: requested.data ?? [],
      payment: {
        ready: Boolean(s && s.bank_name && s.account_number),
        bankName: s?.bank_name ?? "",
        accountName: s?.account_name ?? "",
        accountNumber: s?.account_number ?? "",
        deliveryFee: s?.delivery_fee ?? 0,
      },
    };
  });

export const saveProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        displayName: text(80).optional(),
        phone: text(20).optional(),
        universityId: z.string().uuid().nullable().optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const row: {
      user_id: string;
      display_name?: string;
      phone?: string;
      university_id?: string | null;
      updated_at: string;
    } = {
      user_id: context.userId,
      updated_at: new Date().toISOString(),
    };
    if (data.displayName !== undefined) row.display_name = data.displayName;
    if (data.phone !== undefined) row.phone = data.phone;
    if (data.universityId !== undefined) row.university_id = data.universityId;
    const { error } = await context.supabase
      .from("profiles")
      .upsert(row, { onConflict: "user_id" });
    if (error) throw new Error("Could not save your details");
    return { ok: true };
  });

export const submitVerification = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        fullName: text(100).min(2, "Enter your full name"),
        universityId: z.string().uuid("Choose your university"),
        schoolEmail: z.union([
          z.literal(""),
          z.string().trim().email("Enter a valid email").max(255),
        ]),
        matricNumber: text(40).min(3, "Enter your matric number"),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: existing } = await supabase
      .from("student_verifications")
      .select("id, status")
      .eq("user_id", userId)
      .maybeSingle();
    if (existing?.status === "verified") throw new Error("You are already verified");
    const fields = {
      full_name: data.fullName,
      university_id: data.universityId,
      school_email: data.schoolEmail,
      matric_number: data.matricNumber,
      status: "pending",
      review_note: null,
      reviewed_at: null,
      updated_at: new Date().toISOString(),
    };
    const { error } = existing
      ? await supabase.from("student_verifications").update(fields).eq("id", existing.id)
      : await supabase.from("student_verifications").insert({ ...fields, user_id: userId });
    if (error) throw new Error("Could not send your verification");
    return { ok: true };
  });

export const joinWaitlist = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ universityId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("university_waitlist")
      .upsert(
        { university_id: data.universityId, user_id: context.userId },
        { onConflict: "user_id,university_id", ignoreDuplicates: true },
      );
    if (error) throw new Error("Could not join the waitlist");
    return { ok: true };
  });

export const requestUniversity = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        name: text(120).min(3, "Enter the university's full name"),
        campus: text(80),
        city: text(80),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const campus = data.campus || "Main Campus";
    let universityId: string | null = null;
    let status = "pending";
    const { data: created, error } = await supabase
      .from("universities")
      .insert({ name: data.name, campus, city: data.city, status: "pending", requested_by: userId })
      .select("id")
      .maybeSingle();
    if (created) {
      universityId = created.id;
    } else if (error?.code === "23505") {
      // Someone already asked for this campus: add this student to the same request.
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: existing } = await supabaseAdmin
        .from("universities")
        .select("id, status")
        .ilike(
          "name",
          data.name.replace(/[%_\\]/g, (m) => `\\${m}`),
        )
        .ilike(
          "campus",
          campus.replace(/[%_\\]/g, (m) => `\\${m}`),
        )
        .maybeSingle();
      if (!existing || existing.status === "rejected")
        throw new Error("We can't take requests for this university right now");
      universityId = existing.id;
      status = existing.status;
    } else {
      throw new Error("Could not send your request");
    }
    await supabase
      .from("university_waitlist")
      .upsert(
        { university_id: universityId, user_id: userId },
        { onConflict: "user_id,university_id", ignoreDuplicates: true },
      );
    return { universityId, status };
  });

export const toggleSaved = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ productId: z.string().uuid(), saved: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { error } = data.saved
      ? await supabase
          .from("saved_items")
          .upsert(
            { user_id: userId, product_id: data.productId },
            { onConflict: "user_id,product_id", ignoreDuplicates: true },
          )
      : await supabase
          .from("saved_items")
          .delete()
          .eq("user_id", userId)
          .eq("product_id", data.productId);
    if (error) throw new Error("Could not update your saved items");
    return { ok: true };
  });

export const getSavedProducts = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data } = await context.supabase
      .from("saved_items")
      .select("products(id, name, price, image_url, category, is_active)")
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false })
      .limit(100);
    return (data ?? [])
      .map((r) => r.products)
      .filter((p): p is NonNullable<typeof p> => Boolean(p && p.is_active))
      .map((p) => ({
        id: p.id,
        name: p.name,
        price: p.price,
        imageUrl: p.image_url,
        category: p.category,
      }));
  });

export const createShopRequest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        contactName: text(80).min(2, "Enter your name"),
        phone: text(20).min(7, "Enter a phone number we can reach you on"),
        universityId: z.string().uuid("Choose your campus"),
        items: text(2000).min(3, "Write your shopping list"),
        brands: text(500),
        budget: z.number().int().positive().max(10_000_000).nullable(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { data: uni } = await context.supabase
      .from("universities")
      .select("status")
      .eq("id", data.universityId)
      .maybeSingle();
    if (uni?.status !== "live")
      throw new Error("Shop for me is only available on campuses where we operate");
    const { error } = await context.supabase.from("shop_requests").insert({
      user_id: context.userId,
      contact_name: data.contactName,
      phone: data.phone,
      university_id: data.universityId,
      items: data.items,
      brands: data.brands,
      budget: data.budget,
    });
    if (error) throw new Error("Could not send your list");
    return { ok: true };
  });

export const listMyShopRequests = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data } = await context.supabase
      .from("shop_requests")
      .select("id, items, brands, budget, status, operator_note, created_at")
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false })
      .limit(50);
    return data ?? [];
  });
