import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { BadgeCheck, ChevronLeft, Heart, ShoppingCart, Star } from "lucide-react";

import { ProductImage, Stars, useAddToCart, useSaveToggle } from "@/components/product-card";
import { Page, RouteError, RouteNotFound } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { categoryOf, naira, STUDENT_PROMO } from "@/lib/pricing";
import { productQuery } from "@/lib/queries";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/product/$id")({
  loader: async ({ context, params }) => {
    if (!/^[0-9a-f-]{36}$/i.test(params.id)) throw notFound();
    const data = await context.queryClient.ensureQueryData(productQuery(params.id));
    if (!data) throw notFound();
    return data;
  },
  head: ({ loaderData }) => {
    if (!loaderData)
      return { meta: [{ title: "Product – KAMPUS KART" }, { name: "robots", content: "noindex" }] };
    const p = loaderData.product;
    const title = `${p.name} – KAMPUS KART`;
    const description = (p.description || `${p.name} from ${p.vendor} on KAMPUS KART.`).slice(
      0,
      155,
    );
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "product" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: ProductPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function ProductPage() {
  const { id } = Route.useParams();
  const { queryClient } = Route.useRouteContext();
  const loaded = Route.useLoaderData();
  if (!queryClient.getQueryData(productQuery(id).queryKey)) {
    queryClient.setQueryData(productQuery(id).queryKey, loaded);
  }
  const { data } = useSuspenseQuery(productQuery(id));
  const add = useAddToCart();
  const save = useSaveToggle();
  const view = data ?? loaded;
  const p = view.product;
  const saved = save.isSaved(p.id);
  const soldOut = !p.isPreview && p.stock < 1;
  return (
    <Page>
      <Link
        to="/"
        hash="products"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ChevronLeft className="size-4" /> Back to the shop
      </Link>
      <div className="mt-4 grid gap-8 md:grid-cols-2">
        <ProductImage
          src={p.imageUrl}
          alt={p.name}
          category={p.category}
          eager
          className="rounded-xl"
        />
        <div>
          <span
            className={cn(
              "rounded-full px-2 py-0.5 text-[0.65rem] font-bold uppercase tracking-wide",
              p.isPreview ? "bg-ink text-ink-foreground" : "bg-success text-primary-foreground",
            )}
          >
            {p.isPreview ? "Preview" : "Live product"}
          </span>
          <h1 className="mt-3 text-3xl font-bold tracking-tight">{p.name}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
            <span>
              {categoryOf(p.category)?.label} · sold by {p.vendor}
            </span>
            {p.studentSeller && (
              <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2 py-0.5 text-xs font-semibold text-success">
                <BadgeCheck className="size-3.5" /> Verified student seller
              </span>
            )}
          </p>
          <div className="mt-2">
            <Stars rating={p.rating} count={p.reviewCount} />
          </div>
          <p className="mt-4 font-display text-3xl font-bold">{naira(p.price)}</p>
          {p.unitNote && <p className="text-sm text-muted-foreground">{p.unitNote}</p>}
          {p.category === STUDENT_PROMO.category && (
            <p className="mt-3 rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground">
              Verified students get {STUDENT_PROMO.percent}% off frozen foods, 1–31 January 2027.
            </p>
          )}
          {p.description && <p className="mt-4 whitespace-pre-line">{p.description}</p>}
          <p className="mt-4 text-sm text-muted-foreground">
            {p.isPreview
              ? "This is a preview of what's coming. Only live products from approved campus shops can be ordered."
              : soldOut
                ? "Sold out right now."
                : `${p.stock} in stock · campus pickup or on-campus delivery`}
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button size="lg" disabled={p.isPreview || soldOut} onClick={() => add(p)}>
              <ShoppingCart />{" "}
              {p.isPreview ? "Not on sale yet" : soldOut ? "Sold out" : "Add to cart"}
            </Button>
            <Button
              size="lg"
              variant="outline"
              aria-pressed={saved}
              onClick={() => save.toggle(p.id)}
            >
              <Heart className={cn(saved && "fill-primary text-primary")} />{" "}
              {saved ? "Saved" : "Save"}
            </Button>
          </div>
        </div>
      </div>

      <section className="mt-12">
        <h2 className="text-2xl font-bold tracking-tight">Reviews</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Only students who bought and received this item can review it.
        </p>
        {view.reviews.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed bg-card p-6 text-sm text-muted-foreground">
            No reviews yet.
          </p>
        ) : (
          <ul className="mt-4 grid gap-3 md:grid-cols-2">
            {view.reviews.map((r) => (
              <li key={r.id} className="rounded-xl border bg-card p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-semibold">{r.buyerName}</p>
                  <span className="flex" aria-label={`${r.rating} out of 5`}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className={cn(
                          "size-4",
                          n <= r.rating ? "fill-primary text-primary" : "text-border",
                        )}
                      />
                    ))}
                  </span>
                </div>
                {r.comment && <p className="mt-2 text-sm">{r.comment}</p>}
                <p className="mt-2 text-xs text-muted-foreground">
                  Verified purchase ·{" "}
                  {new Date(r.createdAt).toLocaleDateString("en-NG", { dateStyle: "medium" })}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </Page>
  );
}
