"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { priceOf } from "@/lib/pricing";
import type { Catalog, Product } from "@/lib/types";

export type CartLine = { product: Product; qty: number; price: number };
type Toast = { id: number; text: string; image?: string };

type Store = Catalog & {
  ready: boolean;
  lines: CartLine[];
  count: number;
  subtotal: number;
  comment: string;
  setComment: (v: string) => void;
  add: (productId: string, qty?: number, silent?: boolean) => void;
  setQty: (productId: string, qty: number) => void;
  clear: () => void;
  favorites: string[];
  toggleFavorite: (id: string) => void;
  cartOpen: boolean;
  setCartOpen: (v: boolean) => void;
  toasts: Toast[];
  notify: (text: string, image?: string) => void;
  refresh: () => Promise<void>;
};

const Ctx = createContext<Store | null>(null);
export const useStore = () => useContext(Ctx)!;

// localStorage может быть недоступен (приватный режим)
function read<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "") as T;
  } catch {
    return fallback;
  }
}
function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

export function StoreProvider({ initial, children }: { initial: Catalog; children: React.ReactNode }) {
  const [catalog, setCatalog] = useState(initial);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [comment, setComment] = useState("");
  const [favorites, setFavorites] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toastId = useRef(0);

  useEffect(() => setCatalog(initial), [initial]);

  useEffect(() => {
    const load = () => {
      setCart(read("tobe.cart", {}));
      setComment(read("tobe.comment", ""));
      setFavorites(read("tobe.favorites", []));
    };
    load();
    setReady(true);
    window.addEventListener("storage", load);
    return () => window.removeEventListener("storage", load);
  }, []);

  const saveCart = useCallback((fn: (c: Record<string, number>) => Record<string, number>) => {
    setCart((c) => {
      const next = fn(c);
      write("tobe.cart", next);
      return next;
    });
  }, []);

  const notify = useCallback((text: string, image?: string) => {
    const id = ++toastId.current;
    setToasts((t) => [...t.slice(-2), { id, text, image }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2500);
  }, []);

  const add = useCallback(
    (productId: string, qty = 1, silent = false) => {
      const p = catalog.products.find((x) => x.id === productId);
      if (!p?.available) return;
      saveCart((c) => ({ ...c, [productId]: Math.min(50, (c[productId] ?? 0) + qty) }));
      if (!silent) notify(`${p.name} — в корзине`, p.image);
    },
    [catalog.products, notify, saveCart],
  );

  const setQty = useCallback(
    (productId: string, qty: number) =>
      saveCart((c) => {
        const next = { ...c };
        if (qty <= 0) delete next[productId];
        else next[productId] = Math.min(50, qty);
        return next;
      }),
    [saveCart],
  );

  const lines = useMemo(
    () =>
      Object.entries(cart).flatMap(([id, qty]) => {
        const product = catalog.products.find((p) => p.id === id && p.available);
        return product ? [{ product, qty, price: priceOf(product, catalog.promos).price }] : [];
      }),
    [cart, catalog],
  );

  const refresh = useCallback(async () => {
    const res = await fetch("/api/catalog", { cache: "no-store" });
    if (res.ok) setCatalog(await res.json());
  }, []);

  const value: Store = {
    ...catalog,
    ready,
    lines,
    count: lines.reduce((n, l) => n + l.qty, 0),
    subtotal: lines.reduce((s, l) => s + l.price * l.qty, 0),
    comment,
    setComment: (v) => {
      setComment(v);
      write("tobe.comment", v);
    },
    add,
    setQty,
    clear: () => {
      saveCart(() => ({}));
      setComment("");
      write("tobe.comment", "");
    },
    favorites,
    toggleFavorite: (id) =>
      setFavorites((f) => {
        const next = f.includes(id) ? f.filter((x) => x !== id) : [...f, id];
        write("tobe.favorites", next);
        return next;
      }),
    cartOpen,
    setCartOpen,
    toasts,
    notify,
    refresh,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
