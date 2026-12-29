"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CartLines } from "@/components/shell";
import { useStore } from "@/components/store";
import { deliveryFeeFor, money, normalizePhone } from "@/lib/pricing";
import { PAYMENT_LABEL, PAYMENTS, type Fulfilment, type Payment } from "@/lib/types";

export default function CheckoutPage() {
  const router = useRouter();
  const { lines, subtotal, settings, comment, setComment, clear, ready, refresh } = useStore();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [fulfilment, setFulfilment] = useState<Fulfilment>("delivery");
  const [address, setAddress] = useState("");
  const [payment, setPayment] = useState<Payment>("cash");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const requestId = useRef("");

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("tobe.customer") ?? "{}");
      setName(saved.name ?? "");
      setPhone(saved.phone ?? "");
      setAddress(saved.address ?? "");
    } catch {}
    fetch("/api/auth/me").then((r) => r.json()).then(({ user }) => {
      if (user) {
        setName((v) => v || user.name);
        setPhone((v) => v || user.phone);
      }
    }).catch(() => {});
    void refresh();
  }, [refresh]);

  const fee = deliveryFeeFor(settings, fulfilment, subtotal);
  const total = subtotal + fee;
  const short = settings.minOrder - subtotal;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (sending) return;
    setError("");
    if (!normalizePhone(phone)) return setError("Введите номер в формате +7 7XX XXX XX XX.");
    setSending(true);
    // один идентификатор на попытку: повторная отправка не задвоит заказ
    requestId.current ||= uuid();
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          requestId: requestId.current, name, phone, fulfilment, address, payment, comment,
          items: lines.map((l) => ({ productId: l.product.id, qty: l.qty })),
          expectedTotal: total,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.code === "catalog_changed") await refresh();
        setError(data.error ?? "Не удалось отправить заказ.");
        setSending(false);
        return;
      }
      try {
        localStorage.setItem("tobe.customer", JSON.stringify({ name, phone, address }));
      } catch {}
      clear();
      router.push(`/order/${data.id}?key=${data.key}`);
    } catch {
      setError("Нет связи с сервером. Проверьте интернет и нажмите ещё раз.");
      setSending(false);
    }
  }

  if (!ready) return <div className="wrap py-16">Загружаем корзину…</div>;
  if (!lines.length && !sending) {
    return (
      <div className="wrap py-16 text-center">
        <h1 className="title mb-4">Корзина пуста</h1>
        <Link href="/menu" className="btn-flame">Открыть меню</Link>
      </div>
    );
  }

  const option = "flex min-h-12 cursor-pointer items-center justify-center rounded-xl border-2 border-coal/10 px-3 py-2 text-center font-bold has-checked:border-flame has-checked:bg-cream";

  return (
    <form onSubmit={submit} className="wrap grid gap-8 pt-6 lg:grid-cols-[1.2fr_1fr]">
      <div className="space-y-5">
        <h1 className="title">Оформление заказа</h1>
        <label className="block">
          <span className="label">Имя</span>
          <input className="field" name="name" required minLength={2} maxLength={60} autoComplete="given-name" value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="block">
          <span className="label">Номер телефона</span>
          <input className="field" name="phone" type="tel" required autoComplete="tel" placeholder="+7 7__ ___ __ __" value={phone} onChange={(e) => setPhone(e.target.value)} />
        </label>
        <fieldset>
          <legend className="label">Способ получения</legend>
          <div className="grid grid-cols-2 gap-2">
            {(["delivery", "pickup"] as const).map((v) => (
              <label key={v} className={option}>
                <input type="radio" name="fulfilment" className="sr-only" checked={fulfilment === v} onChange={() => setFulfilment(v)} />
                {v === "delivery" ? "Доставка" : "Самовывоз"}
              </label>
            ))}
          </div>
        </fieldset>
        {fulfilment === "delivery" ? (
          <label className="block">
            <span className="label">Адрес доставки</span>
            <input className="field" name="address" required minLength={5} maxLength={300} autoComplete="street-address" placeholder="Улица, дом, квартира, подъезд" value={address} onChange={(e) => setAddress(e.target.value)} />
          </label>
        ) : (
          <p className="rounded-xl bg-cream p-4">Заберите заказ в TOBE FOOD{settings.address ? `: ${settings.address}` : `, ${settings.city}`}.</p>
        )}
        <fieldset>
          <legend className="label">Способ оплаты</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {PAYMENTS.map((v) => (
              <label key={v} className={option}>
                <input type="radio" name="payment" className="sr-only" checked={payment === v} onChange={() => setPayment(v)} />
                {PAYMENT_LABEL[v]}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="block">
          <span className="label">Комментарий к заказу</span>
          <textarea className="field" name="comment" rows={3} maxLength={500} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Без лука, домофон не работает" />
        </label>
      </div>

      <div className="self-start lg:sticky lg:top-24">
        <h2 className="mb-2 text-xl">Ваш заказ</h2>
        <CartLines />
        <div className="receipt mt-3 space-y-2">
          <Row label="Блюда" value={money(subtotal)} />
          {fulfilment === "delivery" && <Row label="Доставка" value={fee ? money(fee) : "бесплатно"} />}
          <div className="flex justify-between border-t-2 border-dashed border-coal/20 pt-3 text-xl">
            <span className="font-bold">Итого</span>
            <span className="font-display" data-testid="total">{money(total)}</span>
          </div>
          {short > 0 && <p className="text-sm text-ember">До минимального заказа не хватает {money(short)}</p>}
          {error && <p role="alert" className="rounded-xl bg-ember p-3 font-semibold text-white">{error}</p>}
          <button type="submit" className="btn-flame w-full" disabled={sending || short > 0 || !settings.acceptingOrders}>
            {sending ? "Отправляем…" : "Подтвердить заказ"}
          </button>
          <p className="text-xs text-smoke">Имя, телефон и адрес нужны только для выполнения этого заказа.</p>
        </div>
      </div>
    </form>
  );
}

const Row = ({ label, value }: { label: string; value: string }) => (
  <div className="flex justify-between"><span>{label}</span><span>{value}</span></div>
);

// crypto.randomUUID недоступен по http в локальной сети
function uuid() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) =>
    (Number(c) ^ (crypto.getRandomValues(new Uint8Array(1))[0]! & (15 >> (Number(c) / 4)))).toString(16),
  );
}
