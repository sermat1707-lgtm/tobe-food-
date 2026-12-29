"use client";
import { useState } from "react";
import { PROMO_KIND } from "@/components/promo-list";
import { useStore } from "@/components/store";
import { Photo } from "@/components/ui";
import { money } from "@/lib/pricing";
import type { Category, Product, Promo, PromoKind, Settings } from "@/lib/types";
import { api } from "./api";

type Saved = { onSaved: () => Promise<void> };
type Field<T> = {
  key: keyof T & string;
  label: string;
  type?: "text" | "area" | "number" | "check" | "image" | "select";
  options?: [string, string][];
  /** пустое значение — это «не задано», а не 0 */
  optional?: boolean;
};

function Form<T extends object>({ initial, fields, onSubmit, onCancel }: { initial: T; fields: Field<T>[]; onSubmit: (v: T) => Promise<void>; onCancel?: () => void }) {
  const [v, setV] = useState<Record<string, unknown>>({ ...initial } as Record<string, unknown>);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: string, value: unknown) => setV((old) => ({ ...old, [k]: value }));

  async function upload(key: string, file: File) {
    setBusy(true);
    setError("");
    const data = new FormData();
    data.set("file", file);
    const res = await fetch("/api/admin/upload", { method: "POST", body: data });
    const json = await res.json().catch(() => ({}));
    if (res.ok) set(key, json.url);
    else setError(json.error ?? "Не удалось загрузить фото.");
    setBusy(false);
  }

  return (
    <form
      className="grid gap-3 rounded-2xl border-2 border-flame bg-white p-4 sm:grid-cols-2"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        try {
          await onSubmit(v as T);
        } catch (err) {
          setError((err as Error).message);
        }
        setBusy(false);
      }}
    >
      {fields.map((f) => {
        const value = v[f.key];
        if (f.type === "check") {
          return (
            <label key={f.key} className="flex min-h-11 items-center gap-3 font-semibold">
              <input type="checkbox" className="size-5 accent-flame" checked={Boolean(value)} onChange={(e) => set(f.key, e.target.checked)} /> {f.label}
            </label>
          );
        }
        return (
          <label key={f.key} className={`block ${f.type === "area" || f.type === "image" ? "sm:col-span-2" : ""}`}>
            <span className="label">{f.label}</span>
            {f.type === "area" ? (
              <textarea name={f.key} className="field" rows={3} value={String(value ?? "")} onChange={(e) => set(f.key, e.target.value)} />
            ) : f.type === "select" ? (
              <select name={f.key} className="field" value={String(value ?? "")} onChange={(e) => set(f.key, e.target.value === "" ? undefined : f.key === "weekday" ? Number(e.target.value) : e.target.value)}>
                {f.options!.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
              </select>
            ) : f.type === "number" ? (
              <input name={f.key} type="number" step="any" className="field" value={value === undefined ? "" : String(value)} onChange={(e) => set(f.key, e.target.value === "" ? (f.optional ? undefined : 0) : Number(e.target.value))} />
            ) : f.type === "image" ? (
              <span className="flex flex-wrap items-center gap-3">
                <Photo src={String(value ?? "")} alt="" width={160} className="size-20 rounded-xl" />
                <input type="file" accept="image/jpeg,image/png,image/webp" className="max-w-full text-sm" onChange={(e) => e.target.files?.[0] && upload(f.key, e.target.files[0])} />
                <input name={f.key} className="field" placeholder="или ссылка https://" value={String(value ?? "")} onChange={(e) => set(f.key, e.target.value)} />
              </span>
            ) : (
              <input name={f.key} className="field" value={String(value ?? "")} onChange={(e) => set(f.key, e.target.value)} />
            )}
          </label>
        );
      })}
      {error && <p role="alert" className="font-bold text-ember sm:col-span-2">{error}</p>}
      <div className="flex gap-2 sm:col-span-2">
        <button className="btn-flame" disabled={busy}>Сохранить</button>
        {onCancel && <button type="button" className="btn-line" onClick={onCancel}>Отмена</button>}
      </div>
    </form>
  );
}

function Collection<T extends { id: string }>({ table, items, blank, fields, title, subtitle, image, addLabel, onSaved }: Saved & {
  table: "products" | "categories" | "promos";
  items: T[];
  blank: T;
  fields: Field<T>[];
  title: (t: T) => string;
  subtitle?: (t: T) => string;
  image?: (t: T) => string;
  addLabel: string;
}) {
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState("");
  const save = async (v: T) => {
    await api(`/api/admin/items/${table}`, "POST", v);
    await onSaved();
    setEditing(null);
  };
  const del = async (item: T) => {
    if (!confirm(`Удалить «${title(item)}»?`)) return;
    setError("");
    try {
      await api(`/api/admin/items/${table}?id=${encodeURIComponent(item.id)}`, "DELETE");
      await onSaved();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <section className="space-y-3">
      {editing === "" ? <Form initial={blank} fields={fields} onSubmit={save} onCancel={() => setEditing(null)} /> : <button type="button" className="btn-dark" onClick={() => setEditing("")}>{addLabel}</button>}
      {error && <p role="alert" className="font-bold text-ember">{error}</p>}
      <ul className="space-y-2">
        {items.map((item) =>
          editing === item.id ? (
            <li key={item.id}><Form initial={item} fields={fields} onSubmit={save} onCancel={() => setEditing(null)} /></li>
          ) : (
            <li key={item.id} data-item={item.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-coal/10 p-3">
              {image && <Photo src={image(item)} alt="" width={120} className="size-14 rounded-xl" />}
              <div className="min-w-0 flex-1 basis-40">
                <p className="font-bold">{title(item)}</p>
                {subtitle && <p className="text-sm text-smoke">{subtitle(item)}</p>}
              </div>
              <button type="button" className="font-bold underline" onClick={() => setEditing(item.id)}>Изменить</button>
              <button type="button" className="font-bold text-ember underline" onClick={() => del(item)}>Удалить</button>
            </li>
          ),
        )}
      </ul>
    </section>
  );
}

export function Products({ onSaved }: Saved) {
  const { products, categories } = useStore();
  return (
    <Collection<Product>
      table="products" items={products} onSaved={onSaved} addLabel="Добавить блюдо"
      blank={{ id: "", categoryId: categories[0]?.id ?? "", name: "", description: "", ingredients: "", price: 0, image: "", popular: false, available: true, sort: products.length }}
      title={(p) => p.name}
      image={(p) => p.image}
      subtitle={(p) => `${categories.find((c) => c.id === p.categoryId)?.name ?? "Без категории"}, ${money(p.price)}${p.available ? "" : ", скрыто из продажи"}`}
      fields={[
        { key: "name", label: "Название" },
        { key: "categoryId", label: "Категория", type: "select", options: categories.map((c) => [c.id, c.name]) },
        { key: "price", label: "Цена, ₸", type: "number" },
        { key: "oldPrice", label: "Старая цена, ₸ (зачёркнутая)", type: "number", optional: true },
        { key: "description", label: "Описание", type: "area" },
        { key: "ingredients", label: "Состав", type: "area" },
        { key: "image", label: "Фотография (до 4 МБ)", type: "image" },
        { key: "sort", label: "Порядок в меню", type: "number" },
        { key: "popular", label: "Популярное", type: "check" },
        { key: "available", label: "Есть в наличии", type: "check" },
      ]}
    />
  );
}

export function Categories({ onSaved }: Saved) {
  const { categories } = useStore();
  return (
    <Collection<Category>
      table="categories" items={categories} onSaved={onSaved} addLabel="Добавить категорию"
      blank={{ id: "", name: "", sort: categories.length }}
      title={(c) => c.name}
      fields={[{ key: "name", label: "Название" }, { key: "sort", label: "Порядок", type: "number" }]}
    />
  );
}

export function Promos({ onSaved }: Saved) {
  const { promos, products } = useStore();
  const days = ["Воскресенье", "Понедельник", "Вторник", "Среда", "Четверг", "Пятница", "Суббота"];
  return (
    <Collection<Promo>
      table="promos" items={promos} onSaved={onSaved} addLabel="Добавить акцию"
      blank={{ id: "", kind: "special", title: "", text: "", image: "", active: true }}
      title={(p) => p.title}
      image={(p) => p.image}
      subtitle={(p) => `${PROMO_KIND[p.kind]}${p.discountPercent ? `, скидка ${p.discountPercent}%` : ""}${p.weekday != null ? `, ${days[p.weekday]!.toLowerCase()}` : ""}${p.active ? "" : ", выключена"}`}
      fields={[
        { key: "title", label: "Заголовок" },
        { key: "kind", label: "Раздел", type: "select", options: Object.entries(PROMO_KIND) as [PromoKind, string][] },
        { key: "text", label: "Текст", type: "area" },
        { key: "productId", label: "Блюдо", type: "select", options: [["", "Без блюда"], ...products.map((p) => [p.id, p.name] as [string, string])] },
        { key: "discountPercent", label: "Скидка на это блюдо, %", type: "number", optional: true },
        { key: "weekday", label: "День недели", type: "select", options: [["", "Каждый день"], ...days.map((d, i) => [String(i), d] as [string, string])] },
        { key: "image", label: "Фотография", type: "image" },
        { key: "active", label: "Показывать на сайте", type: "check" },
      ]}
    />
  );
}

export function SettingsForm({ onSaved }: Saved) {
  const { settings, notify } = useStore();
  return (
    <section className="space-y-3">
      <Form<Settings>
        initial={settings}
        onSubmit={async (v) => { await api("/api/admin/settings", "POST", v); await onSaved(); }}
        fields={[
          { key: "acceptingOrders", label: "Принимаем онлайн-заказы", type: "check" },
          { key: "name", label: "Название" },
          { key: "city", label: "Город" },
          { key: "address", label: "Адрес" },
          { key: "phone", label: "Телефон" },
          { key: "hours", label: "График работы" },
          { key: "whatsapp", label: "Ссылка WhatsApp (https://wa.me/7…)" },
          { key: "instagram", label: "Ссылка Instagram" },
          { key: "lat", label: "Широта на карте", type: "number" },
          { key: "lng", label: "Долгота на карте", type: "number" },
          { key: "deliveryFee", label: "Стоимость доставки, ₸", type: "number" },
          { key: "freeDeliveryFrom", label: "Бесплатная доставка от, ₸ (0 — нет)", type: "number" },
          { key: "minOrder", label: "Минимальный заказ, ₸", type: "number" },
          { key: "about", label: "О заведении", type: "area" },
        ]}
      />
      <button type="button" className="btn-line" onClick={async () => {
        try {
          await api("/api/admin/telegram-test", "POST", {});
          notify("Тестовое сообщение отправлено");
        } catch (e) {
          notify((e as Error).message);
        }
      }}>Проверить Telegram</button>
    </section>
  );
}
