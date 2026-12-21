import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { BadgeCheck, Heart, Plus, Star } from "lucide-react";
import { toast } from "sonner";

import { useAuthDialog } from "@/components/auth-dialog";
import { Button } from "@/components/ui/button";
import { useAction } from "@/hooks/use-action";
import { useMe } from "@/hooks/use-me";
import { toggleSaved } from "@/lib/account.functions";
import type { Product } from "@/lib/catalog.functions";
import { categoryImage } from "@/lib/category-images";
import { categoryOf, naira } from "@/lib/pricing";
import { useCart } from "@/lib/store";
import { cn } from "@/lib/utils";

export function useAddToCart() {
  const cart = useCart();
  return (p: Product) => {
    if (p.isPreview || !p.universityId) {
      toast(
        "This is a preview item. Only live products from approved campus shops can be ordered.",
      );
      return;
    }
    if (p.stock < 1) {
      toast.error("This item is sold out right now.");
      return;
    }
    const result = cart.add({
      productId: p.id,
      name: p.name,
      price: p.price,
      category: p.category,
      imageUrl: p.imageUrl,
      vendor: p.vendor,
      universityId: p.universityId,
      stock: p.stock,
    });
    if (result === "added") toast.success(`${p.name} added to your cart`);
    else if (result === "max") toast.error(`Only ${p.stock} in stock`);
    else toast.error("Your cart has items from another campus. Empty it first to shop here.");
  };
}

export function useSaveToggle() {
  const { session, me } = useMe();
  const openSignIn = useAuthDialog();
  const mutation = useAction(useServerFn(toggleSaved), { keys: [["me"], ["saved"]] });
  return {
    isSaved: (productId: string) => me?.savedIds.includes(productId) ?? false,
    toggle: (productId: string) => {
      if (!session) {
        openSignIn({ reason: "Sign in to save products and find them again in your account." });
        return;
      }
      mutation.mutate({ productId, saved: !(me?.savedIds.includes(productId) ?? false) });
    },
  };
}

export function Stars({ rating, count }: { rating: number | null; count: number }) {
  if (rating === null || count === 0) return null;
  return (
    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
      <Star className="size-3.5 fill-primary text-primary" />
      <span className="font-semibold text-foreground">{rating.toFixed(1)}</span> ({count})
    </span>
  );
}

export function ProductImage({
  src,
  alt,
  category,
  className,
  eager = false,
}: {
  src: string | null;
  alt: string;
  category: string;
  className?: string;
  eager?: boolean;
}) {
  // A product without its own photo borrows its category's photo, softened so it reads as a stand-in.
  const fallback = src ? null : categoryImage(category);
  const shown = src ?? fallback;
  return shown ? (
    <img
      src={shown}
      alt={alt}
      width={600}
      height={450}
      loading={eager ? "eager" : "lazy"}
      className={cn(
        "aspect-4/3 w-full bg-secondary object-cover",
        fallback && "opacity-80 saturate-75",
        className,
      )}
    />
  ) : (
    <div
      aria-hidden
      className={cn("grid aspect-4/3 w-full place-items-center bg-secondary text-5xl", className)}
    >
      {categoryOf(category)?.emoji ?? "🛒"}
    </div>
  );
}

export function ProductCard({ product }: { product: Product }) {
  const add = useAddToCart();
  const save = useSaveToggle();
  const saved = save.isSaved(product.id);
  const soldOut = !product.isPreview && product.stock < 1;
  return (
    <article className="surface group relative flex flex-col overflow-hidden">
      <Link to="/product/$id" params={{ id: product.id }} className="block">
        <ProductImage src={product.imageUrl} alt={product.name} category={product.category} />
      </Link>
      <span
        className={cn(
          "absolute left-2.5 top-2.5 rounded-full px-2.5 py-1 text-[0.65rem] font-semibold uppercase tracking-wide",
          product.isPreview
            ? "bg-ink/75 text-ink-foreground"
            : "bg-success text-primary-foreground",
        )}
      >
        {product.isPreview ? "Preview" : "Live product"}
      </span>
      <button
        type="button"
        aria-label={saved ? `Remove ${product.name} from saved` : `Save ${product.name}`}
        aria-pressed={saved}
        onClick={() => save.toggle(product.id)}
        className="absolute right-2.5 top-2.5 grid size-10 place-items-center rounded-full bg-card/90 shadow-sm"
      >
        <Heart className={cn("size-4", saved && "fill-primary text-primary")} />
      </button>
      <div className="flex flex-1 flex-col gap-1.5 p-3.5 md:p-4">
        <p className="flex min-w-0 items-center gap-1 text-xs text-muted-foreground">
          <span className="truncate">{product.vendor}</span>
          {product.studentSeller && (
            <BadgeCheck
              className="size-3.5 shrink-0 text-success"
              aria-label="Verified student seller"
            />
          )}
        </p>
        <Link
          to="/product/$id"
          params={{ id: product.id }}
          className="line-clamp-2 font-display text-[0.95rem] font-semibold leading-snug hover:text-primary"
        >
          {product.name}
        </Link>
        <p className="line-clamp-1 text-xs text-muted-foreground">{product.unitNote}</p>
        <Stars rating={product.rating} count={product.reviewCount} />
        <div className="mt-auto grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 pt-3">
          <p className="truncate font-display text-lg font-bold">{naira(product.price)}</p>
          <Button
            size="sm"
            variant={product.isPreview ? "outline" : "default"}
            disabled={soldOut}
            onClick={() => add(product)}
            aria-label={`Add ${product.name} to cart`}
          >
            <Plus /> {soldOut ? "Sold out" : "Add"}
          </Button>
        </div>
      </div>
    </article>
  );
}
