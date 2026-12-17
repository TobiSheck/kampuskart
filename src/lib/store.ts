import { useSyncExternalStore } from "react";

// Small browser-storage stores for the basket and the chosen campus (both exist before sign-in).
function createStore<T>(key: string, initial: T) {
  let value = initial;
  let loaded = false;
  const listeners = new Set<() => void>();
  const load = () => {
    if (loaded || typeof window === "undefined") return;
    loaded = true;
    try {
      const raw = window.localStorage.getItem(key);
      if (raw) value = JSON.parse(raw) as T;
    } catch {
      value = initial;
    }
  };
  return {
    get: () => {
      load();
      return value;
    },
    set: (next: T) => {
      value = next;
      loaded = true;
      try {
        window.localStorage.setItem(key, JSON.stringify(next));
      } catch {
        // storage full or blocked: keep the value for this visit
      }
      listeners.forEach((l) => l());
    },
    subscribe: (l: () => void) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    initial,
  };
}

export type CartItem = {
  productId: string;
  name: string;
  price: number;
  category: string;
  imageUrl: string | null;
  vendor: string;
  universityId: string;
  stock: number;
  quantity: number;
};

const cartStore = createStore<CartItem[]>("kk_cart", []);
const campusStore = createStore<string | null>("kk_campus", null);

export function useCart() {
  const items = useSyncExternalStore(cartStore.subscribe, cartStore.get, () => cartStore.initial);
  return {
    items,
    count: items.reduce((n, i) => n + i.quantity, 0),
    add(item: Omit<CartItem, "quantity">): "added" | "other-campus" | "max" {
      const current = cartStore.get();
      if (current.some((i) => i.universityId !== item.universityId)) return "other-campus";
      const existing = current.find((i) => i.productId === item.productId);
      if (existing) {
        if (existing.quantity >= item.stock) return "max";
        cartStore.set(
          current.map((i) =>
            i.productId === item.productId ? { ...i, ...item, quantity: i.quantity + 1 } : i,
          ),
        );
      } else {
        cartStore.set([...current, { ...item, quantity: 1 }]);
      }
      return "added";
    },
    setQuantity(productId: string, quantity: number) {
      cartStore.set(
        cartStore
          .get()
          .map((i) =>
            i.productId === productId
              ? { ...i, quantity: Math.min(quantity, Math.max(i.stock, 1)) }
              : i,
          )
          .filter((i) => i.quantity > 0),
      );
    },
    clear() {
      cartStore.set([]);
    },
  };
}

export function useCampusId(): [string | null, (id: string | null) => void] {
  const id = useSyncExternalStore(
    campusStore.subscribe,
    campusStore.get,
    () => campusStore.initial,
  );
  return [id, campusStore.set];
}
