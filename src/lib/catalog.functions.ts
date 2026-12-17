import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { publicClient } from "./public-client.server";

export type University = {
  id: string;
  name: string;
  campus: string;
  city: string;
  status: string;
};

export type Product = {
  id: string;
  name: string;
  description: string;
  category: string;
  price: number;
  unitNote: string;
  imageUrl: string | null;
  badge: string | null;
  vendor: string;
  shopId: string | null;
  universityId: string | null;
  stock: number;
  isPreview: boolean;
  studentSeller: boolean;
  rating: number | null;
  reviewCount: number;
};

export const getUniversities = createServerFn({ method: "GET" }).handler(
  async (): Promise<University[]> => {
    const { data, error } = await publicClient()
      .from("universities")
      .select("id, name, campus, city, status")
      .order("status")
      .order("name")
      .order("campus")
      .limit(1000);
    if (error) throw new Error("Could not load universities");
    return data;
  },
);

const PRODUCT_COLUMNS =
  "id, name, description, category, price, unit_note, image_url, badge, preview_vendor, shop_id, university_id, stock, is_preview, shops(name, student_verified)";

type ProductRow = {
  id: string;
  name: string;
  description: string;
  category: string;
  price: number;
  unit_note: string;
  image_url: string | null;
  badge: string | null;
  preview_vendor: string | null;
  shop_id: string | null;
  university_id: string | null;
  stock: number;
  is_preview: boolean;
  shops: { name: string; student_verified: boolean } | null;
};

function toProduct(
  row: ProductRow,
  ratings: Map<string, { average: number; count: number }>,
): Product {
  const r = ratings.get(row.id);
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    category: row.category,
    price: row.price,
    unitNote: row.unit_note,
    imageUrl: row.image_url,
    badge: row.badge,
    vendor: row.shops?.name ?? row.preview_vendor ?? "KAMPUS KART",
    shopId: row.shop_id,
    universityId: row.university_id,
    stock: row.stock,
    isPreview: row.is_preview,
    studentSeller: row.shops?.student_verified ?? false,
    rating: r ? r.average : null,
    reviewCount: r ? r.count : 0,
  };
}

async function ratingsFor(ids: string[]) {
  const map = new Map<string, { average: number; count: number }>();
  if (ids.length === 0) return map;
  const { data } = await publicClient()
    .from("product_ratings")
    .select("product_id, average, review_count")
    .in("product_id", ids);
  for (const r of data ?? []) {
    if (r.product_id)
      map.set(r.product_id, { average: Number(r.average ?? 0), count: r.review_count ?? 0 });
  }
  return map;
}

export const getCampusCatalog = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ universityId: z.string().uuid().nullable() }).parse(d))
  .handler(async ({ data }) => {
    const db = publicClient();
    let query = db
      .from("products")
      .select(PRODUCT_COLUMNS)
      .order("is_preview")
      .order("created_at", { ascending: false })
      .order("id")
      .limit(500);
    query = data.universityId
      ? query.or(`university_id.eq.${data.universityId},is_preview.eq.true`)
      : query.eq("is_preview", true);
    const [products, shops, points] = await Promise.all([
      query,
      data.universityId
        ? db
            .from("shops")
            .select("id, name, description, student_verified")
            .eq("university_id", data.universityId)
            .order("name")
            .limit(200)
        : Promise.resolve({ data: [], error: null }),
      data.universityId
        ? db
            .from("pickup_points")
            .select("id, name, details")
            .eq("university_id", data.universityId)
            .eq("is_active", true)
            .order("name")
        : Promise.resolve({ data: [], error: null }),
    ]);
    if (products.error) throw new Error("Could not load products");
    const rows = products.data as unknown as ProductRow[];
    const ratings = await ratingsFor(rows.filter((r) => !r.is_preview).map((r) => r.id));
    return {
      products: rows.map((r) => toProduct(r, ratings)),
      shops: (shops.data ?? []).map((s) => ({
        id: s.id,
        name: s.name,
        description: s.description,
        studentSeller: s.student_verified,
      })),
      pickupPoints: points.data ?? [],
    };
  });

export const getProduct = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => {
    const db = publicClient();
    const { data: row } = await db
      .from("products")
      .select(PRODUCT_COLUMNS)
      .eq("id", data.id)
      .maybeSingle();
    if (!row) return null;
    const [ratings, reviews] = await Promise.all([
      ratingsFor([data.id]),
      db
        .from("reviews")
        .select("id, buyer_name, rating, comment, created_at")
        .eq("product_id", data.id)
        .order("created_at", { ascending: false })
        .limit(50),
    ]);
    return {
      product: toProduct(row as unknown as ProductRow, ratings),
      reviews: (reviews.data ?? []).map((r) => ({
        id: r.id,
        buyerName: r.buyer_name,
        rating: r.rating,
        comment: r.comment,
        createdAt: r.created_at,
      })),
    };
  });
