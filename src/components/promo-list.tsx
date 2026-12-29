"use client";
import Link from "next/link";
import { isPromoLive, money, priceOf } from "@/lib/pricing";
import type { Promo, PromoKind } from "@/lib/types";
import { useStore } from "./store";
import { Photo } from "./ui";

export const PROMO_KIND: Record<PromoKind, string> = {
  day: "Акции дня",
  combo: "Комбо по выгодной цене",
  special: "Специальные предложения",
  discount: "Скидки",
};

export function PromoCard({ promo }: { promo: Promo }) {
  const { products, promos, add } = useStore();
  const product = products.find((p) => p.id === promo.productId && p.available);
  return (
    <article className="relative flex min-h-64 flex-col justify-end overflow-hidden rounded-3xl bg-coal text-white">
      <Photo src={promo.image || product?.image || ""} alt="" width={900} className="absolute inset-0 size-full" />
      <div className="absolute inset-0 bg-linear-to-t from-coal via-coal/70 to-transparent" />
      <div className="relative space-y-2 p-5 pt-24">
        <h3 className="text-xl leading-snug">{promo.title}</h3>
        <p className="text-sm text-white/85">{promo.text}</p>
        {product ? (
          <button type="button" className="btn-flame" onClick={() => add(product.id)}>
            В корзину за {money(priceOf(product, promos).price)}
          </button>
        ) : (
          <Link href="/menu" className="btn-flame">Открыть меню</Link>
        )}
      </div>
    </article>
  );
}

export function useLivePromos() {
  const { promos } = useStore();
  return promos.filter((p) => isPromoLive(p));
}
