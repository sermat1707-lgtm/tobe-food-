"use client";
import Link from "next/link";
import { Flame, Leaf, Timer } from "lucide-react";
import { money, priceOf } from "@/lib/pricing";
import { useStore } from "@/components/store";
import { ProductGrid } from "@/components/product-card";
import { PromoCard, useLivePromos } from "@/components/promo-list";
import { Photo } from "@/components/ui";

const perks = [
  { icon: Leaf, title: "Свежие продукты", text: "Овощи нарезаем в течение дня, лепёшки греем перед сборкой." },
  { icon: Timer, title: "Быстрое приготовление", text: "Начинаем готовить, как только заказ пришёл на кухню." },
  { icon: Flame, title: "Вкусная еда", text: "Мясо с вертела, гриль и свои соусы." },
];

export default function HomePage() {
  const { products, promos, categories, settings } = useStore();
  const live = useLivePromos();
  const popular = products.filter((p) => p.popular && p.available).slice(0, 8);
  const star = products.find((p) => p.id === "doner-classic") ?? popular[0];

  return (
    <>
      <section className="overflow-hidden bg-coal text-white">
        <div className="wrap grid items-center gap-8 pt-8 pb-10 md:grid-cols-[1.05fr_1fr] md:py-16">
          <div className="space-y-5">
            <h1 className="text-[2.5rem] leading-[1.05] sm:text-6xl lg:text-7xl">Твой любимый вкус — рядом!</h1>
            <p className="max-w-md text-lg text-white/75">TOBE FOOD — донеры, шаурма и бургеры в Темиртау. Доставим домой или соберём к вашему приходу.</p>
            <div className="flex flex-wrap gap-3">
              <Link href="/menu" className="btn-flame min-h-14 px-8 text-lg">Заказать сейчас</Link>
              <Link href="/promos" className="btn min-h-14 border-2 border-white/30 hover:border-white">Акции</Link>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-lg">
            <div className="absolute inset-0 translate-x-3 translate-y-3 rotate-3 rounded-[2.5rem] bg-flame" />
            <Photo src="https://images.unsplash.com/photo-1699728088614-7d1d4277414b" alt="Донер с мясом и овощами" width={1100} eager className="relative aspect-[5/4] w-full rounded-[2.5rem]" />
            {star && (
              <Link href="/menu#doner" className="absolute -bottom-5 -left-1 grid size-28 -rotate-12 place-content-center rounded-full bg-butter text-center text-coal shadow-xl transition hover:rotate-0 sm:-left-6 sm:size-32">
                <span className="text-sm font-bold">Донер от</span>
                <span className="font-display text-lg sm:text-xl">{money(priceOf(star, promos).price)}</span>
              </Link>
            )}
          </div>
        </div>
      </section>

      <nav className="border-b border-coal/10 bg-cream" aria-label="Категории меню">
        <div className="wrap flex gap-2 overflow-x-auto py-4 [scrollbar-width:none]">
          {categories.map((c) => (
            <Link key={c.id} href={`/menu#${c.id}`} className="shrink-0 rounded-full border border-coal/10 bg-white px-5 py-2.5 font-bold transition hover:bg-coal hover:text-white">{c.name}</Link>
          ))}
        </div>
      </nav>

      <section className="wrap pt-12">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <h2 className="title">Популярные блюда</h2>
          <Link href="/menu" className="font-bold text-ember underline underline-offset-4">Всё меню</Link>
        </div>
        <ProductGrid products={popular} />
      </section>

      {live.length > 0 && (
        <section className="wrap pt-16">
          <h2 className="title mb-6">Акции и специальные предложения</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {live.slice(0, 4).map((p) => <PromoCard key={p.id} promo={p} />)}
          </div>
        </section>
      )}

      <section className="wrap grid gap-6 pt-16 md:grid-cols-3">
        {perks.map(({ icon: Icon, title, text }) => (
          <div key={title} className="flex gap-4">
            <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-flame"><Icon aria-hidden /></span>
            <div>
              <h3 className="text-lg">{title}</h3>
              <p className="text-smoke">{text}</p>
            </div>
          </div>
        ))}
      </section>

      <section className="wrap pt-16">
        <div className="grid overflow-hidden rounded-3xl bg-cream md:grid-cols-2">
          <Photo src="https://images.unsplash.com/photo-1529006557810-274b9b2fc783" alt="Мясо и овощи для донера" width={900} className="h-64 w-full md:h-full" />
          <div className="space-y-4 p-6 sm:p-10">
            <h2 className="title">О нашей донерной</h2>
            <p>{settings.about}</p>
            <dl className="space-y-1">
              <div><dt className="inline font-bold">Город: </dt><dd className="inline">{settings.city}</dd></div>
              {settings.address && <div><dt className="inline font-bold">Адрес: </dt><dd className="inline">{settings.address}</dd></div>}
              {settings.hours && <div><dt className="inline font-bold">Работаем: </dt><dd className="inline">{settings.hours}</dd></div>}
            </dl>
            <Link href="/contacts" className="btn-dark">Как нас найти</Link>
          </div>
        </div>
      </section>
    </>
  );
}
