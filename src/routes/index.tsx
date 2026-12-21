import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BadgeCheck,
  MapPin,
  PackageCheck,
  Search,
  Snowflake,
  Store,
  X,
} from "lucide-react";
import { z } from "zod";

import heroBag from "@/assets/hero-bag.webp.asset.json";
import { CampusPicker, campusLabel, useCampus } from "@/components/campus-picker";
import { ProductCard } from "@/components/product-card";
import { Empty, RouteError, RouteNotFound } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { CATEGORY_IMAGES } from "@/lib/category-images";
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

// The page's one motion moment: each letter fades in after the one before it.
function Written({ text, start }: { text: string; start: number }) {
  return (
    <span aria-hidden>
      {Array.from(text).map((ch, i) => (
        <span
          // The text never changes, so the position is a stable key.
          key={i}
          className="write-char"
          style={{ animationDelay: `${300 + (start + i) * 55}ms` }}
        >
          {ch}
        </span>
      ))}
    </span>
  );
}

const TAGLINE = ["Your campus.", "Your cart."] as const;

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
      <section className="relative isolate overflow-hidden bg-ink text-ink-foreground">
        <div aria-hidden className="hero-glow absolute inset-0 -z-10" />
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-16 pt-12 md:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] md:gap-16 md:px-6 md:py-24">
          <div>
            <p className="glass-dark inline-flex max-w-full items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium">
              <MapPin className="size-3.5 shrink-0 text-primary-glow" />
              <span className="truncate">
                {campus ? `Shopping at ${campusLabel(campus)}` : "Choose your campus to start"}
              </span>
            </p>
            <h1
              aria-label={TAGLINE.join(" ")}
              className="mt-7 text-[3.4rem] font-medium leading-[0.98] md:text-[5.25rem]"
            >
              <span className="block">
                <Written text={TAGLINE[0]} start={0} />
              </span>
              <span className="relative block w-fit pb-3 italic text-primary-glow">
                <Written text={TAGLINE[1]} start={TAGLINE[0].length} />
                <svg
                  aria-hidden
                  viewBox="0 0 300 14"
                  preserveAspectRatio="none"
                  className="absolute inset-x-0 bottom-0 h-3 w-full text-primary"
                >
                  <path
                    d="M3 9 C 60 2, 120 12, 180 6 S 270 3, 297 8"
                    pathLength={1}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={3}
                    strokeLinecap="round"
                    className="write-line"
                    style={{ animationDelay: "1650ms" }}
                  />
                </svg>
              </span>
            </h1>
            <p className="mt-7 max-w-md text-base/7 opacity-75 md:text-lg/8">
              Groceries, hot meals and everyday essentials from approved shops on your own campus.
              Pick up between lectures or get it delivered to your hostel.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Button asChild size="lg" className="h-12 rounded-full px-6">
                <a href="#products">
                  Shop campus picks <ArrowRight />
                </a>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="glass-dark h-12 rounded-full px-6 text-ink-foreground hover:text-ink-foreground"
              >
                <Link to="/shop-for-me">Shop for me</Link>
              </Button>
            </div>
          </div>

          <div className="relative">
            <img
              src={heroBag.url}
              alt="A paper bag filled with plantain, tomatoes, bread, juice and a bowl of jollof rice"
              width={960}
              height={1200}
              fetchPriority="high"
              className="aspect-square w-full rounded-3xl object-cover object-bottom md:aspect-4/5"
            />
            <div className="glass-dark absolute inset-x-3 bottom-3 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3.5 rounded-2xl p-4 md:inset-x-5 md:bottom-5 md:p-5">
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
                <Snowflake className="size-5" />
              </span>
              <div className="min-w-0">
                <p className="font-semibold leading-snug">10% off frozen foods for students</p>
                <p className="mt-0.5 text-sm opacity-80">
                  1–31 January 2027.{" "}
                  <Link to="/account" className="font-semibold underline underline-offset-4">
                    Verify as a student
                  </Link>
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-5 md:px-6">
        <section
          aria-label="Categories"
          className="-mx-5 mt-10 overflow-x-auto px-5 no-scrollbar md:mx-0 md:mt-16 md:px-0"
        >
          <ul className="flex gap-4 md:grid md:grid-cols-7 md:gap-5">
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
                  aria-current={category === c.id ? "true" : undefined}
                  className="grid w-22 justify-items-center gap-2.5 text-center text-xs font-medium md:w-auto md:text-sm"
                >
                  <img
                    src={CATEGORY_IMAGES[c.id]}
                    alt=""
                    width={400}
                    height={400}
                    loading="lazy"
                    className={cn(
                      "aspect-square w-full rounded-2xl object-cover ring-1 ring-border ring-offset-2 ring-offset-background",
                      category === c.id && "ring-2 ring-primary",
                    )}
                  />
                  <span className={cn(category === c.id && "font-semibold text-primary")}>
                    {c.label}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section id="products" className="scroll-mt-36 pt-14 md:pt-24">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="eyebrow">{campus ? campusLabel(campus) : "Preview"}</p>
              <h2 className="mt-2 text-3xl font-medium md:text-4xl">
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
            <div className="surface mt-6 grid gap-4 p-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] sm:items-center">
              <p className="text-sm/6 text-muted-foreground">
                <span className="font-semibold text-foreground">Choose your campus</span> to see
                live products you can order. Until then you're looking at previews.
              </p>
              <CampusPicker variant="field" />
            </div>
          )}

          {products.length === 0 ? (
            <div className="mt-6">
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
                <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-6 lg:grid-cols-4">
                  {live.map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>
              )}
              {preview.length > 0 && (
                <>
                  {campus && (
                    <p className="mt-10 text-sm text-muted-foreground">
                      {live.length === 0
                        ? "No shop has published products on this campus yet. These previews show what's coming:"
                        : "Previews of what's coming next:"}
                    </p>
                  )}
                  <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-6 lg:grid-cols-4">
                    {preview.map((p) => (
                      <ProductCard key={p.id} product={p} />
                    ))}
                  </div>
                </>
              )}
            </>
          )}
        </section>

        <section className="relative isolate mt-20 grid gap-8 overflow-hidden rounded-3xl bg-primary p-8 text-primary-foreground md:mt-28 md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:p-14">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider opacity-80">Shop for me</p>
            <h2 className="mt-3 text-4xl font-medium leading-[1.05] md:text-5xl">
              Send the list. <span className="italic">We'll find the rest.</span>
            </h2>
            <p className="mt-4 max-w-xl text-base/7 opacity-90">
              Tell us what you need and the brands you prefer. We shop it for you and bring it to
              your campus.
            </p>
          </div>
          <Button asChild size="lg" variant="secondary" className="h-12 rounded-full px-6">
            <Link to="/shop-for-me">
              Send my list <ArrowRight />
            </Link>
          </Button>
        </section>

        <section className="mt-20 md:mt-28">
          <p className="eyebrow">Trusted sellers</p>
          <h2 className="mt-2 text-3xl font-medium md:text-4xl">Meet the campus shops</h2>
          {data.shops.length === 0 ? (
            <div className="surface mt-6 grid gap-4 p-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
              <p className="text-sm/6 text-muted-foreground">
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
            <ul className="mt-6 grid gap-4 sm:grid-cols-2 md:gap-6 lg:grid-cols-3">
              {data.shops.map((s) => (
                <li key={s.id} className="surface p-5">
                  <p className="flex items-center gap-1.5 font-display font-semibold">
                    <Store className="size-4 shrink-0 text-primary" />
                    <span className="truncate">{s.name}</span>
                    {s.studentSeller && (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-success-soft px-2 py-0.5 text-xs font-semibold text-success">
                        <BadgeCheck className="size-3.5" /> Student seller
                      </span>
                    )}
                  </p>
                  <p className="mt-2 line-clamp-2 text-sm/6 text-muted-foreground">
                    {s.description || "Approved campus shop"}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="mt-20 md:mt-28">
          <p className="eyebrow">How it works</p>
          <h2 className="mt-2 text-3xl font-medium md:text-4xl">Three steps to your door</h2>
          <ol className="mt-6 grid gap-4 md:grid-cols-3 md:gap-6">
            {STEPS.map((s, i) => (
              <li key={s.title} className="surface p-6 md:p-8">
                <div className="flex items-center justify-between gap-3">
                  <span className="grid size-12 place-items-center rounded-full bg-secondary">
                    <s.icon className="size-5 text-primary" />
                  </span>
                  <span className="font-serif text-4xl italic text-muted-foreground/50">
                    {i + 1}
                  </span>
                </div>
                <h3 className="mt-6 text-lg font-semibold">{s.title}</h3>
                <p className="mt-2 text-sm/6 text-muted-foreground">{s.text}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </>
  );
}
