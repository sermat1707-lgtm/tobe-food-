"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { money } from "@/lib/pricing";
import { FULFILMENT_LABEL, PAYMENT_LABEL, STATUS_LABEL, STATUSES, type Order, type OrderStatus } from "@/lib/types";
import { api } from "./api";

function beep() {
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    osc.connect(ctx.destination);
    osc.frequency.value = 880;
    osc.start();
    osc.stop(ctx.currentTime + 0.3);
  } catch {}
}

export function Orders() {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [filter, setFilter] = useState<OrderStatus | "all">("all");
  const [error, setError] = useState("");
  const known = useRef<Set<string> | null>(null);

  const load = useCallback(async () => {
    try {
      const { orders } = await api<{ orders: Order[] }>("/api/admin/orders");
      const fresh = known.current && orders.some((o) => !known.current!.has(o.id));
      known.current = new Set(orders.map((o) => o.id));
      if (fresh) beep();
      setOrders(orders);
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  useEffect(() => {
    void load();
    const t = setInterval(load, 10000);
    return () => clearInterval(t);
  }, [load]);

  useEffect(() => {
    const n = orders?.filter((o) => o.status === "new").length ?? 0;
    document.title = n ? `(${n}) Новые заказы — TOBE FOOD` : "Админ-панель — TOBE FOOD";
  }, [orders]);

  async function patch(id: string, data: { status?: OrderStatus; resend?: boolean }) {
    try {
      await api("/api/admin/orders", "PATCH", { id, ...data });
    } catch (e) {
      setError((e as Error).message);
    }
    await load();
  }

  if (!orders) return <p>{error || "Загружаем заказы…"}</p>;
  const shown = orders.filter((o) => filter === "all" || o.status === filter);

  return (
    <section>
      {error && <p role="alert" className="mb-3 font-bold text-ember">{error}</p>}
      <div className="mb-4 flex flex-wrap gap-2">
        {(["all", ...STATUSES] as const).map((s) => (
          <button key={s} type="button" aria-pressed={filter === s} onClick={() => setFilter(s)} className="rounded-full border border-coal/15 px-4 py-2 text-sm font-bold aria-pressed:bg-coal aria-pressed:text-white">
            {s === "all" ? "Все" : STATUS_LABEL[s]} ({s === "all" ? orders.length : orders.filter((o) => o.status === s).length})
          </button>
        ))}
      </div>
      {shown.length === 0 && <p>Здесь появятся новые заказы. Список обновляется каждые 10 секунд.</p>}
      <ul className="grid gap-3 md:grid-cols-2">
        {shown.map((o) => (
          <li key={o.id} data-order={o.number} className={`rounded-2xl border-2 p-4 ${o.status === "new" ? "border-flame bg-cream" : "border-coal/10"}`}>
            <div className="flex justify-between gap-2"><b>№ {o.number}</b><b>{money(o.total)}</b></div>
            <p className="text-sm text-smoke">{new Date(o.createdAt).toLocaleString("ru-RU")}</p>
            <p className="mt-2 font-semibold">{o.name}, <a className="underline" href={`tel:${o.phone}`}>{o.phone}</a></p>
            <p>{FULFILMENT_LABEL[o.fulfilment]}{o.address && `: ${o.address}`}</p>
            <p className="text-sm">{PAYMENT_LABEL[o.payment]}</p>
            <ul className="my-2 list-disc pl-5">{o.lines.map((l) => <li key={l.productId}>{l.name} × {l.qty}</li>)}</ul>
            {o.comment && <p className="mb-2 rounded-lg bg-butter/40 p-2 text-sm">{o.comment}</p>}
            {o.telegram !== "sent" && (
              <p className="mb-2 text-sm font-semibold text-ember">
                Не отправлен в Telegram{o.telegramError ? `: ${o.telegramError}` : ""}.{" "}
                <button type="button" className="underline" onClick={() => patch(o.id, { resend: true })}>Отправить снова</button>
              </p>
            )}
            <label className="block">
              <span className="label">Статус</span>
              <select className="field" value={o.status} onChange={(e) => patch(o.id, { status: e.target.value as OrderStatus })}>
                {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
              </select>
            </label>
          </li>
        ))}
      </ul>
    </section>
  );
}
