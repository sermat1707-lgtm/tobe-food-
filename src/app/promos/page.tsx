"use client";
import { PROMO_KIND, PromoCard, useLivePromos } from "@/components/promo-list";
import type { PromoKind } from "@/lib/types";

export default function PromosPage() {
  const live = useLivePromos();
  return (
    <div className="wrap pt-6">
      <h1 className="title">Акции</h1>
      {live.length === 0 && <p className="py-10">Сегодня акций нет. Загляните позже.</p>}
      {(Object.keys(PROMO_KIND) as PromoKind[]).map((kind) => {
        const items = live.filter((p) => p.kind === kind);
        return items.length ? (
          <section key={kind} className="pt-8">
            <h2 className="mb-4 text-2xl">{PROMO_KIND[kind]}</h2>
            <div className="grid gap-4 md:grid-cols-2">
              {items.map((p) => <PromoCard key={p.id} promo={p} />)}
            </div>
          </section>
        ) : null;
      })}
    </div>
  );
}
