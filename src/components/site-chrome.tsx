import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Download,
  Home,
  ListChecks,
  LogOut,
  Package,
  Search,
  Settings,
  ShoppingCart,
  Store,
  User,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { useAuthActions, useAuthDialog } from "@/components/auth-dialog";
import { CampusPicker } from "@/components/campus-picker";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useInstallPrompt } from "@/hooks/use-install";
import { useMe } from "@/hooks/use-me";
import { lovable } from "@/integrations/lovable-client";
import { useCart } from "@/lib/store";
import { cn } from "@/lib/utils";

export function Logo() {
  return (
    <Link to="/" className="flex shrink-0 items-center gap-2" aria-label="KAMPUS KART home">
      <img src="/icon-192.png" alt="" width={36} height={36} className="size-9 rounded-md" />
      <span className="hidden font-display text-lg font-bold leading-none tracking-tight sm:block">
        KAMPUS <span className="text-primary">KART</span>
      </span>
    </Link>
  );
}

function SearchBox({ className }: { className?: string }) {
  const navigate = useNavigate();
  const current = useRouterState({
    select: (s) =>
      s.location.pathname === "/"
        ? String((s.location.search as Record<string, unknown>)["q"] ?? "")
        : "",
  });
  const [value, setValue] = useState(current);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const q = value.trim();
    void navigate({ to: "/", search: q ? { q } : {}, hash: "products" });
  };
  return (
    <form onSubmit={submit} role="search" className={cn("relative min-w-0", className)}>
      <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      <input
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Search rice, jollof, soap…"
        aria-label="Search products"
        className="h-11 w-full rounded-full border border-input bg-card/70 pl-10 pr-4 text-sm outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
      />
    </form>
  );
}

function AccountMenu() {
  const { session, sessionPending, me } = useMe();
  const openSignIn = useAuthDialog();
  const actions = useAuthActions();
  if (!session) {
    return (
      <Button size="sm" disabled={sessionPending} onClick={() => openSignIn()}>
        Sign in
      </Button>
    );
  }
  const name = session.user.name || session.user.email || "Your account";
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Your account"
          className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-full border bg-secondary text-sm font-bold"
        >
          {session.user.image ? (
            <img src={session.user.image} alt="" className="size-full object-cover" />
          ) : (
            name.slice(0, 1).toUpperCase()
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="truncate">{name}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to="/orders">
            <Package /> My orders
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/account">
            <User /> Account and verification
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/seller">
            <Store /> {me?.shop ? "My shop" : "Start selling"}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={() => {
            const { error } = lovable.auth.openAccount({ locale: "en" });
            if (error) toast.error(error.message ?? "Could not open your account settings.");
          }}
        >
          <Settings /> Manage account
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => actions.signOut()}>
          <LogOut /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function SiteHeader() {
  const cart = useCart();
  const selling = useRouterState({ select: (s) => s.location.pathname.startsWith("/seller") });
  return (
    <header className="glass sticky top-0 z-40 border-x-0 border-t-0">
      <div className="mx-auto grid max-w-6xl grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2.5 px-5 py-3 md:gap-4 md:px-6">
        <Logo />
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] items-center gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,15rem)]">
          <SearchBox className="hidden md:block" />
          <CampusPicker className="justify-self-end max-md:w-full" />
        </div>
        <div className="flex items-center gap-1.5 md:gap-2">
          <nav
            aria-label="Buy or sell"
            className="hidden rounded-full border bg-card p-0.5 text-sm font-semibold sm:flex"
          >
            <Link
              to="/"
              className={cn("rounded-full px-3 py-1.5", !selling && "bg-ink text-ink-foreground")}
            >
              Buy
            </Link>
            <Link
              to="/seller"
              className={cn("rounded-full px-3 py-1.5", selling && "bg-ink text-ink-foreground")}
            >
              Sell
            </Link>
          </nav>
          <Link
            to="/cart"
            aria-label={`Cart, ${cart.count} items`}
            className="relative grid size-10 shrink-0 place-items-center rounded-full hover:bg-secondary"
          >
            <ShoppingCart className="size-5" />
            {cart.count > 0 && (
              <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-[0.7rem] font-bold text-primary-foreground">
                {cart.count}
              </span>
            )}
          </Link>
          <AccountMenu />
        </div>
      </div>
      <div className="px-5 pb-3 md:hidden">
        <SearchBox />
      </div>
    </header>
  );
}

export function InstallButton({ className }: { className?: string }) {
  const { canInstall, install } = useInstallPrompt();
  if (!canInstall) return null;
  return (
    <Button variant="outline" size="sm" className={className} onClick={install}>
      <Download /> Install the app
    </Button>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-20 bg-ink pb-24 text-ink-foreground md:mt-28 md:pb-0">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 sm:grid-cols-2 md:grid-cols-4 md:px-6 md:py-20">
        <div className="sm:col-span-2">
          <p className="font-display text-xl font-bold">KAMPUS KART</p>
          <p className="mt-2 font-serif text-2xl italic opacity-90">Your campus. Your cart.</p>
          <p className="mt-4 max-w-sm text-sm opacity-70">
            Groceries, meals and essentials from approved shops on your own campus, with pickup
            points and on-campus delivery.
          </p>
          <InstallButton className="mt-4 border-ink-foreground/30 bg-transparent text-ink-foreground hover:bg-ink-foreground/10 hover:text-ink-foreground" />
        </div>
        <nav aria-label="Shop" className="grid content-start gap-3 text-sm">
          <p className="font-semibold">Shop</p>
          <Link to="/" className="opacity-80 hover:opacity-100">
            Campus picks
          </Link>
          <Link to="/shop-for-me" className="opacity-80 hover:opacity-100">
            Shop for me
          </Link>
          <Link to="/orders" className="opacity-80 hover:opacity-100">
            My orders
          </Link>
        </nav>
        <nav aria-label="More" className="grid content-start gap-3 text-sm">
          <p className="font-semibold">More</p>
          <Link to="/seller" className="opacity-80 hover:opacity-100">
            Sell on KAMPUS KART
          </Link>
          <Link to="/account" className="opacity-80 hover:opacity-100">
            Student verification
          </Link>
          <Link to="/help" className="opacity-80 hover:opacity-100">
            Help and how it works
          </Link>
        </nav>
      </div>
    </footer>
  );
}

export function MobileBar() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const cart = useCart();
  const items = [
    { to: "/", label: "Shop", icon: Home },
    { to: "/shop-for-me", label: "Shop for me", icon: ListChecks },
    { to: "/cart", label: "Cart", icon: ShoppingCart },
    { to: "/orders", label: "Orders", icon: Package },
    { to: "/account", label: "Account", icon: User },
  ] as const;
  return (
    <nav
      aria-label="Main"
      className="glass fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-40 grid grid-cols-5 rounded-full px-1.5 md:hidden"
    >
      {items.map(({ to, label, icon: Icon }) => {
        const active = to === "/" ? pathname === "/" : pathname.startsWith(to);
        return (
          <Link
            key={to}
            to={to}
            className={cn(
              "relative grid justify-items-center gap-0.5 py-2.5 text-[0.68rem] font-medium",
              active ? "text-primary" : "text-muted-foreground",
            )}
          >
            <Icon className="size-5" />
            {label}
            {to === "/cart" && cart.count > 0 && (
              <span className="absolute left-1/2 top-1 ml-2 grid h-4 min-w-4 place-items-center rounded-full bg-primary px-1 text-[0.6rem] font-bold text-primary-foreground">
                {cart.count}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
