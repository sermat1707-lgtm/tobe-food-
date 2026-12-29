import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, Phone } from "lucide-react";
import { get, getSettings } from "@/lib/db";
import { safeEqual } from "@/lib/auth";
import { money } from "@/lib/pricing";
import { publicOrder } from "@/lib/orders";
import { FULFILMENT_LABEL, PAYMENT_LABEL, STATUS_LABEL } from "@/lib/types";
import { AutoRefresh } from "./auto-refresh";

export const metadata = { robots: { index: false } };

export default async function OrderPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ key?: string }> }) {
  const [{ id }, { key }] = await Promise.all([params, searchParams]);
  const [found, settings] = await Promise.all([get("orders", id), getSettings()]);
  if (!found || !key || !safeEqual(key, found.accessKey)) notFound();
  const order = publicOrder(found);
  const steps = ["new", "cooking", "ready", "delivered"] as const;
  const at = steps.indexOf(order.status as (typeof steps)[number]);
  const done = order.status === "delivered" || order.status === "cancelled";

  return (
    <div className="wrap max-w-xl pt-8">
      {!done && <AutoRefresh />}
      <div className="animate-pop text-center">
        <span className="mx-auto mb-4 grid size-20 place-items-center rounded-full bg-flame"><Check size={40} strokeWidth={3} /></span>
        <h1 className="title">Спасибо, {order.name}!</h1>
        <p className="mt-2 text-lg">Заказ № <b>{order.number}</b> сохранён.</p>
        {order.telegram !== "sent" && (
          <p role="alert" className="mt-4 rounded-2xl bg-butter p-4 font-semibold">
            Мы не смогли отправить уведомление на кухню. Пожалуйста, позвоните и назовите номер заказа{settings.phone ? `: ${settings.phone}` : "."}
          </p>
        )}
        {settings.phone && (
          <a className="btn-line mt-4" href={`tel:${settings.phone.replace(/[^\d+]/g, "")}`}><Phone size={18} /> Позвонить</a>
        )}
      </div>

      {order.status === "cancelled" ? (
        <p className="mt-6 rounded-2xl bg-ember p-4 text-center font-bold text-white">Заказ отменён</p>
      ) : (
        <ol className="mt-8 grid grid-cols-4 gap-1 text-center text-xs font-bold sm:text-sm" aria-label="Статус заказа">
          {steps.map((s, i) => (
            <li key={s} aria-current={i === at ? "step" : undefined}>
              <span className={`mb-2 block h-2 rounded-full ${i <= at ? "bg-flame" : "bg-coal/10"}`} />
              <span className={i === at ? "text-ember" : "text-smoke"}>{s === "new" ? "Принят" : s === "delivered" && order.fulfilment === "pickup" ? "Выдан" : STATUS_LABEL[s]}</span>
            </li>
          ))}
        </ol>
      )}

      <div className="receipt mt-6 space-y-2">
        {order.lines.map((l) => (
          <div key={l.productId} className="flex justify-between gap-3">
            <span>{l.name} × {l.qty}</span>
            <span className="whitespace-nowrap">{money(l.price * l.qty)}</span>
          </div>
        ))}
        {order.deliveryFee > 0 && <div className="flex justify-between"><span>Доставка</span><span>{money(order.deliveryFee)}</span></div>}
        <div className="flex justify-between border-t-2 border-dashed border-coal/20 pt-3 text-xl font-bold"><span>Итого</span><span>{money(order.total)}</span></div>
        <div className="pt-3 text-sm text-smoke">
          <p>{FULFILMENT_LABEL[order.fulfilment]}{order.address ? `: ${order.address}` : ""}</p>
          <p>{PAYMENT_LABEL[order.payment]}</p>
          <p>{order.phone}</p>
          {order.comment && <p>Комментарий: {order.comment}</p>}
        </div>
      </div>
      <Link href="/menu" className="btn-dark mt-6 w-full">Вернуться в меню</Link>
    </div>
  );
}
