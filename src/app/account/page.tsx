"use client";
import { useCallback, useEffect, useState } from "react";
import { RotateCcw } from "lucide-react";
import { useStore } from "@/components/store";
import { money } from "@/lib/pricing";
import { STATUS_LABEL, type Order } from "@/lib/types";

type Me = { name: string; phone: string } | null;
type PastOrder = Omit<Order, "userId" | "telegram">;

export default function AccountPage() {
  const { add, products, notify, setCartOpen } = useStore();
  const [user, setUser] = useState<Me | undefined>(undefined);
  const [orders, setOrders] = useState<PastOrder[]>([]);
  const [mode, setMode] = useState<"login" | "register">("login");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const me = await fetch("/api/auth/me").then((r) => r.json()).catch(() => ({ user: null }));
    setUser(me.user ?? null);
    if (me.user) {
      const res = await fetch("/api/account/orders");
      if (res.ok) setOrders((await res.json()).orders);
    }
  }, []);
  useEffect(() => void load(), [load]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch(`/api/auth/${mode}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(Object.fromEntries(new FormData(e.currentTarget))),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(data.error ?? "Не получилось. Попробуйте ещё раз.");
    await load();
  }

  function repeat(order: PastOrder) {
    const available = order.lines.filter((l) => products.some((p) => p.id === l.productId && p.available));
    if (!available.length) return notify("Этих блюд сейчас нет в меню");
    available.forEach((l) => add(l.productId, l.qty, true));
    notify(available.length === order.lines.length ? "Заказ добавлен в корзину" : "Добавили то, что есть в наличии");
    setCartOpen(true);
  }

  if (user === undefined) return <div className="wrap py-16">Загружаем…</div>;

  if (!user) {
    return (
      <div className="wrap max-w-md pt-8">
        <h1 className="title mb-2">{mode === "login" ? "Вход" : "Регистрация"}</h1>
        <p className="mb-6 text-smoke">В кабинете сохраняются заказы, чтобы повторить их в одно нажатие. Заказывать можно и без регистрации.</p>
        <form onSubmit={submit} className="space-y-4">
          {mode === "register" && <label className="block"><span className="label">Имя</span><input className="field" name="name" required minLength={2} autoComplete="given-name" /></label>}
          <label className="block"><span className="label">Номер телефона</span><input className="field" name="phone" type="tel" required autoComplete="tel" placeholder="+7 7__ ___ __ __" /></label>
          <label className="block"><span className="label">Пароль, от 8 символов</span><input className="field" name="password" type="password" required minLength={8} autoComplete={mode === "login" ? "current-password" : "new-password"} /></label>
          {error && <p role="alert" className="font-semibold text-ember">{error}</p>}
          <button className="btn-flame w-full" disabled={busy}>{mode === "login" ? "Войти" : "Зарегистрироваться"}</button>
        </form>
        <button type="button" className="mt-4 w-full font-bold text-ember underline" onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}>
          {mode === "login" ? "Создать аккаунт" : "У меня уже есть аккаунт"}
        </button>
      </div>
    );
  }

  return (
    <div className="wrap max-w-2xl pt-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="title">{user.name}</h1><p className="text-smoke">{user.phone}</p></div>
        <button type="button" className="btn-line" onClick={async () => { await fetch("/api/auth/logout", { method: "POST" }); setOrders([]); await load(); }}>Выйти</button>
      </div>
      <h2 className="mb-3 text-2xl">Мои заказы</h2>
      {orders.length === 0 && <p>Заказов пока нет. Здесь появятся те, что вы оформите после входа.</p>}
      <ul className="space-y-3">
        {orders.map((o) => (
          <li key={o.id} className="rounded-3xl border border-coal/10 p-4">
            <div className="flex justify-between gap-3 font-bold"><span>№ {o.number}</span><span>{money(o.total)}</span></div>
            <p className="text-sm text-smoke">{new Date(o.createdAt).toLocaleString("ru-RU", { dateStyle: "long", timeStyle: "short" })}, {STATUS_LABEL[o.status].toLowerCase()}</p>
            <p className="my-2 text-sm">{o.lines.map((l) => `${l.name} × ${l.qty}`).join(", ")}</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn-flame" onClick={() => repeat(o)}><RotateCcw size={18} /> Повторить заказ</button>
              <a className="btn-line" href={`/order/${o.id}?key=${o.accessKey}`}>Статус</a>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
