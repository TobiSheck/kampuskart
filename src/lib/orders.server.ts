import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";

// Cancels an order and puts its items back in stock. Call only after checking the caller may cancel it.
export async function cancelAndRestock(
  admin: SupabaseClient<Database>,
  orderId: string,
  reason: string,
) {
  const { data: updated, error } = await admin
    .from("orders")
    .update({ status: "cancelled", cancelled_reason: reason })
    .eq("id", orderId)
    .neq("status", "cancelled")
    .select("id");
  if (error) throw new Error("Could not cancel the order");
  if (!updated.length) return;
  const { data: items } = await admin
    .from("order_items")
    .select("product_id, quantity")
    .eq("order_id", orderId);
  await Promise.all(
    (items ?? [])
      .filter((i) => i.product_id)
      .map((i) => admin.rpc("restore_stock", { _product: i.product_id!, _qty: i.quantity })),
  );
}
