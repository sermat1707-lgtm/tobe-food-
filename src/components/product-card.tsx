"use client";
import { useState } from "react";
import { Heart, ShoppingBag, X } from "lucide-react";
import { money, priceOf } from "@/lib/pricing";
import type { Product } from "@/lib/types";
import { useStore } from "./store";
import { Photo, Stepper } from "./ui";

export function ProductCard({ product }: { product: Product }) {
  const { promos, add, favorites, toggleFavorite } = useStore();
  const [qty, setQty] = useState(1);
  const [open, setOpen] = useState(false);
  const { price, oldPrice, percent } = priceOf(product, promos);
  const liked = favorites.includes(product.id);
  const addNow = () => {
    add(product.id, qty);
    setQty(1);
    setOpen(false);
  };

  const prices = (
    <p className="flex flex-wrap items-baseline gap-x-2">
      <span className="font-display text-lg whitespace-nowrap">{money(price)}</span>
      {oldPrice && oldPrice > price ? <s className="text-sm whitespace-nowrap text-smoke">{money(oldPrice)}</s> : null}
    </p>
  );
  const buy = (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <Stepper value={qty} min={1} onChange={setQty} label={product.name} />
      <button type="button" className="btn-flame min-h-11 flex-1 px-4 text-sm whitespace-nowrap" disabled={!product.available} onClick={addNow}>
        <ShoppingBag size={16} aria-hidden /> {product.available ? "В корзину" : "Нет в наличии"}
      </button>
    </div>
  );

  return (
    <article className="group flex flex-col overflow-hidden rounded-3xl border border-coal/10 bg-white transition hover:-translate-y-1 hover:shadow-xl hover:shadow-ember/15" data-product={product.id}>
      <div className="relative">
        <button type="button" className="block w-full overflow-hidden" onClick={() => setOpen(true)} aria-label={`Подробнее: ${product.name}`}>
          <Photo src={product.image} alt={product.name} width={600} className="aspect-[4/3] w-full transition duration-500 group-hover:scale-105" />
        </button>
        {percent > 0 && <span className="absolute top-3 left-3 rounded-full bg-butter px-3 py-1 text-sm font-extrabold">−{percent}%</span>}
        <button type="button" onClick={() => toggleFavorite(product.id)} aria-pressed={liked} aria-label={liked ? "Убрать из избранного" : "В избранное"} className="absolute top-3 right-3 grid size-11 place-items-center rounded-full bg-white/95 shadow">
          <Heart size={20} className={liked ? "fill-flame text-flame" : ""} />
        </button>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="text-lg leading-tight">{product.name}</h3>
        <p className="text-sm text-coal/80">{product.description}</p>
        <p className="text-xs text-smoke"><span className="font-semibold">Состав:</span> {product.ingredients}</p>
        <div className="mt-auto space-y-3 pt-2">
          {prices}
          {buy}
        </div>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-coal/70 sm:items-center sm:p-6" onClick={() => setOpen(false)} onKeyDown={(e) => e.key === "Escape" && setOpen(false)} role="dialog" aria-modal="true" aria-label={product.name}>
          <div className="max-h-[92dvh] w-full max-w-lg animate-pop overflow-y-auto rounded-t-3xl bg-white sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
            <div className="relative">
              <Photo src={product.image} alt={product.name} width={1000} className="aspect-[4/3] w-full" />
              <button type="button" autoFocus onClick={() => setOpen(false)} className="absolute top-3 right-3 grid size-11 place-items-center rounded-full bg-white" aria-label="Закрыть">
                <X />
              </button>
            </div>
            <div className="space-y-3 p-5 pb-8">
              <h3 className="text-2xl">{product.name}</h3>
              <p>{product.description}</p>
              <p className="text-sm text-smoke"><span className="font-semibold">Состав:</span> {product.ingredients}</p>
              {prices}
              {buy}
            </div>
          </div>
        </div>
      )}
    </article>
  );
}

export const ProductGrid = ({ products }: { products: Product[] }) => (
  <div className="grid gap-4 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
    {products.map((p) => <ProductCard key={p.id} product={p} />)}
  </div>
);
