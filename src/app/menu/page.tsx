"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Heart, Search, X } from "lucide-react";
import { useStore } from "@/components/store";
import { ProductGrid } from "@/components/product-card";

export default function MenuPage() {
  return <Suspense><Menu /></Suspense>;
}

const norm = (s: string) => s.toLowerCase().replaceAll("ё", "е");

function Menu() {
  const params = useSearchParams();
  const { categories, products, favorites } = useStore();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [onlyFav, setOnlyFav] = useState(false);
  const [onlyPopular, setOnlyPopular] = useState(false);

  useEffect(() => setOnlyFav(params.get("favorites") === "1"), [params]);
  useEffect(() => {
    const apply = () => setCategory(window.location.hash.slice(1) || "all");
    apply();
    window.addEventListener("hashchange", apply);
    return () => window.removeEventListener("hashchange", apply);
  }, []);

  const words = norm(query).split(/\s+/).filter(Boolean);
  const found = products.filter(
    (p) =>
      (category === "all" || p.categoryId === category) &&
      (!onlyFav || favorites.includes(p.id)) &&
      (!onlyPopular || p.popular) &&
      words.every((w) => norm(`${p.name} ${p.description} ${p.ingredients}`).includes(w)),
  );

  const pick = (id: string) => {
    setCategory(id);
    history.replaceState(null, "", id === "all" ? location.pathname + location.search : `#${id}`);
  };

  const chip = "shrink-0 rounded-full border border-coal/10 px-4 py-2 text-sm font-bold transition aria-pressed:border-coal aria-pressed:bg-coal aria-pressed:text-white";

  return (
    <div className="wrap pt-6">
      <h1 className="title mb-4">Меню</h1>
      <div className="sticky top-16 z-30 -mx-4 space-y-3 border-b border-coal/10 bg-white px-4 py-3 sm:-mx-6 sm:px-6">
        <label className="relative block">
          <Search size={20} className="absolute top-3.5 left-4 text-smoke" aria-hidden />
          <input type="search" className="field pr-12 pl-12 [&::-webkit-search-cancel-button]:hidden" placeholder="Поиск: донер, сыр, курица" aria-label="Поиск по меню" value={query} onChange={(e) => setQuery(e.target.value)} />
          {query && <button type="button" onClick={() => setQuery("")} className="absolute top-1.5 right-2 grid size-9 place-items-center" aria-label="Очистить поиск"><X size={18} /></button>}
        </label>
        <div className="flex gap-2 overflow-x-auto [scrollbar-width:none]" role="group" aria-label="Фильтры">
          <button type="button" className={chip} aria-pressed={category === "all"} onClick={() => pick("all")}>Всё</button>
          {categories.map((c) => (
            <button type="button" key={c.id} className={chip} aria-pressed={category === c.id} onClick={() => pick(c.id)}>{c.name}</button>
          ))}
          <button type="button" className={chip} aria-pressed={onlyPopular} onClick={() => setOnlyPopular(!onlyPopular)}>Популярное</button>
          <button type="button" className={`${chip} inline-flex items-center gap-1`} aria-pressed={onlyFav} onClick={() => setOnlyFav(!onlyFav)}><Heart size={14} /> Избранное</button>
        </div>
      </div>

      {found.length === 0 ? (
        <div className="py-16 text-center">
          <p className="mb-4 text-lg">{onlyFav && favorites.length === 0 ? "Нажмите на сердечко у блюда, и оно появится здесь." : "Ничего не нашли. Попробуйте другое слово или уберите фильтры."}</p>
          <button type="button" className="btn-dark" onClick={() => { setQuery(""); pick("all"); setOnlyFav(false); setOnlyPopular(false); }}>Показать всё меню</button>
        </div>
      ) : (
        categories.map((c) => {
          const items = found.filter((p) => p.categoryId === c.id);
          return items.length ? (
            <section key={c.id} className="pt-8">
              <h2 className="mb-4 text-2xl">{c.name}</h2>
              <ProductGrid products={items} />
            </section>
          ) : null;
        })
      )}
    </div>
  );
}
