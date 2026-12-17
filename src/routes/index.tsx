import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { BadgeCheck, MapPin, PackageCheck, Search, Snowflake, Store, X } from "lucide-react";
import { z } from "zod";

import brand from "@/assets/kampus-kart-brand.webp.asset.json";
import { CampusPicker, campusLabel, useCampus } from "@/components/campus-picker";
import { ProductCard } from "@/components/product-card";
import { Empty, RouteError, RouteNotFound } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { CATEGORIES, categoryOf } from "@/lib/pricing";
import { catalogQuery } from "@/lib/queries";
import { cn } from "@/lib/utils";

const TITLE = "KAMPUS KART – Campus shopping, made easier";
const DESCRIPTION =
  "Shop groceries, cooked meals, fresh produce and essentials from approved shops on your campus. Pick up on campus or get it delivered to your hostel.";

export const Route = createFileRoute("/")({
  validateSearch: z.object({ q: z.string().optional(), category: z.string().optional() }),
  loader: ({ context }) => context.queryClient.ensureQueryData(catalogQuery(null)),
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

const STEPS = [
  {
    icon: MapPin,
    title: "Pick your campus",
    text: "Type your university. If we operate there you can shop straight away; if not, join its waitlist.",
  },
  {
    icon: Search,
    title: "Find your good stuff",
    text: "Browse approved campus shops, or send us a list and we shop for you.",
  },
  {
    icon: PackageCheck,
    title: "Pickup or delivery",
    text: "Collect at a campus pickup point or have it brought to your hostel.",
  },
];

function Index() {
  const { q, category } = Route.useSearch();
  const { queryClient } = Route.useRouteContext();
  const previews = Route.useLoaderData();
  if (!queryClient.getQueryData(catalogQuery(null).queryKey)) {
    queryClient.setQueryData(catalogQuery(null).queryKey, previews);
  }
  const { campus } = useCampus();
  const catalog = useQuery({
    ...catalogQuery(campus?.id ?? null),
    placeholderData: keepPreviousData,
  });
  const data = catalog.data ?? previews;
  const words = (q ?? "").toLowerCase().split(/\s+/).filter(Boolean);
  const products = data.products.filter((p) => {
    if (category && p.category !== category) return false;
    const hay = `${p.name} ${p.description} ${p.vendor} ${p.unitNote}`.toLowerCase();
    return words.every((w) => hay.includes(w));
  });
  const live = products.filter((p) => !p.isPreview);
  const preview = products.filter((p) => p.isPreview);
  const filtered = Boolean(q || category);

  return (
    <>
      <section className="bg-ink text-ink-foreground">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-10 md:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] md:py-16">
          <div>
            <p className="eyebrow">Your campus. Your cart.</p>
            <h1 className="mt-3 text-4xl font-bold leading-[1.05] tracking-tight md:text-6xl">
              Campus shopping, made easier.
            </h1>
            <p className="mt-4 max-w-md text-base opacity-80 md:text-lg">
              Groceries, hot meals and everyday essentials from approved shops on your own campus.
              Pick up between lectures or get it delivered to your hostel.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <a href="#products">Shop campus picks</a>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-ink-foreground/40 bg-transparent text-ink-foreground hover:bg-ink-foreground/10 hover:text-ink-foreground"
              >
                <Link to="/shop-for-me">Shop for me</Link>
              </Button>
            </div>
            <p className="mt-6 flex items-center gap-2 text-sm opacity-80">
              <MapPin className="size-4 shrink-0 text-primary" />
              {campus ? (
                <span>Shopping at {campusLabel(campus)}</span>
              ) : (
                <span>
                  Type your university in the bar above to see what's live on your campus.
                </span>
              )}
            </p>
          </div>
          <img
            src={brand.url}
            alt="KAMPUS KART – Your Campus. Your Cart."
            width={768}
            height={512}
            fetchPriority="high"
            className="w-full -rotate-1 rounded-xl shadow-2xl"
          />
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4">
        <section aria-label="Categories" className="-mx-4 mt-6 overflow-x-auto px-4 no-scrollbar">
          <ul className="flex gap-2 md:grid md:grid-cols-7">
            {CATEGORIES.map((c) => (
              <li key={c.id} className="shrink-0">
                <Link
                  to="/"
                  search={
                    category === c.id
                      ? q
                        ? { q }
                        : {}
                      : q
                        ? { q, category: c.id }
                        : { category: c.id }
                  }
                  hash="products"
                  className={cn(
                    "grid w-24 justify-items-center gap-1 rounded-xl border bg-card px-2 py-3 text-center text-xs font-semibold md:w-auto",
                    category === c.id && "border-primary bg-accent",
                  )}
                >
                  <span className="text-2xl" aria-hidden>
                    {c.emoji}
                  </span>
                  {c.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-6 grid gap-4 rounded-xl bg-accent p-5 text-accent-foreground sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center">
          <span className="grid size-12 place-items-center rounded-full bg-card">
            <Snowflake className="size-6 text-primary" />
          </span>
          <div>
            <h2 className="text-xl font-bold">10% student discount on frozen foods</h2>
            <p className="text-sm opacity-80">
              For verified students, 1–31 January 2027. The discount is taken off at checkout.
            </p>
          </div>
          <Button asChild variant="secondary" className="bg-card">
            <Link to="/account">Verify as a student</Link>
          </Button>
        </section>

        <section id="products" className="scroll-mt-32 pt-10">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="eyebrow">{campus ? campusLabel(campus) : "Preview"}</p>
              <h2 className="text-2xl font-bold tracking-tight">
                {category ? (categoryOf(category)?.label ?? "Products") : "Campus picks"}
                {q ? ` for “${q}”` : ""}
              </h2>
            </div>
            {filtered && (
              <Button asChild variant="ghost" size="sm">
                <Link to="/" hash="products">
                  <X /> Clear filters
                </Link>
              </Button>
            )}
          </div>

          {!campus && (
            <div className="mt-4 grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] sm:items-center">
              <p className="text-sm text-muted-foreground">
                <span className="font-semibold text-foreground">Choose your campus</span> to see
                live products you can order. Until then you're looking at previews.
              </p>
              <CampusPicker variant="field" />
            </div>
          )}

          {products.length === 0 ? (
            <div className="mt-4">
              <Empty title={filtered ? "Nothing matches that yet" : "No products here yet"}>
                <p>
                  {filtered
                    ? "Try another word or category, or send us your list and we'll find it for you."
                    : "Shops on this campus are still setting up."}
                </p>
                <Button asChild className="mt-4" variant="outline">
                  <Link to="/shop-for-me">Shop for me</Link>
                </Button>
              </Empty>
            </div>
          ) : (
            <>
              {live.length > 0 && (
                <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
                  {live.map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>
              )}
              {preview.length > 0 && (
                <>
                  {campus && (
                    <p className="mt-8 text-sm text-muted-foreground">
                      {live.length === 0
                        ? "No shop has published products on this campus yet. These previews show what's coming:"
                        : "Previews of what's coming next:"}
                    </p>
                  )}
                  <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
                    {preview.map((p) => (
                      <ProductCard key={p.id} product={p} />
                    ))}
                  </div>
                </>
              )}
            </>
          )}
        </section>

        <section className="mt-12 grid gap-6 rounded-xl bg-primary p-6 text-primary-foreground md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:p-10">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider opacity-80">Shop for me</p>
            <h2 className="mt-1 text-3xl font-bold tracking-tight">
              Send the list. We'll find the rest.
            </h2>
            <p className="mt-2 max-w-xl opacity-90">
              Tell us what you need and the brands you prefer. We shop it for you and bring it to
              your campus.
            </p>
          </div>
          <Button asChild size="lg" variant="secondary">
            <Link to="/shop-for-me">Send my list</Link>
          </Button>
        </section>

        <section className="mt-12">
          <p className="eyebrow">Trusted sellers</p>
          <h2 className="text-2xl font-bold tracking-tight">Meet the campus shops</h2>
          {data.shops.length === 0 ? (
            <div className="mt-4 grid gap-3 rounded-xl border bg-card p-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
              <p className="text-sm text-muted-foreground">
                {campus
                  ? "No shop is open on this campus yet. Be the first: every seller is checked and approved before selling."
                  : "Choose your campus to see its shops. Every seller is checked and approved before selling."}
              </p>
              <Button asChild variant="outline">
                <Link to="/seller">
                  <Store /> Open a shop
                </Link>
              </Button>
            </div>
          ) : (
            <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {data.shops.map((s) => (
                <li key={s.id} className="rounded-xl border bg-card p-4">
                  <p className="flex items-center gap-1.5 font-display font-semibold">
                    <Store className="size-4 shrink-0 text-primary" />
                    <span className="truncate">{s.name}</span>
                    {s.studentSeller && (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-success-soft px-2 py-0.5 text-xs font-semibold text-success">
                        <BadgeCheck className="size-3.5" /> Student seller
                      </span>
                    )}
                  </p>
                  <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                    {s.description || "Approved campus shop"}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="mt-12">
          <p className="eyebrow">How it works</p>
          <h2 className="text-2xl font-bold tracking-tight">Three steps to your door</h2>
          <ol className="mt-4 grid gap-3 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="rounded-xl border bg-card p-5">
                <div className="flex items-center gap-3">
                  <span className="grid size-10 place-items-center rounded-full bg-secondary">
                    <s.icon className="size-5 text-primary" />
                  </span>
                  <span className="font-display text-sm font-bold text-muted-foreground">
                    Step {i + 1}
                  </span>
                </div>
                <h3 className="mt-3 text-lg font-semibold">{s.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{s.text}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </>
  );
}
