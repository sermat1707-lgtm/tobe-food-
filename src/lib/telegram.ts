import "server-only";
import { money } from "./pricing";
import { FULFILMENT_LABEL, PAYMENT_LABEL, type Order } from "./types";

export const telegramConfigured = () => Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID);

export function orderMessage(o: Order) {
  const when = new Intl.DateTimeFormat("ru-RU", { timeZone: "Asia/Almaty", dateStyle: "short", timeStyle: "short" }).format(new Date(o.createdAt));
  return [
    "🔥 НОВЫЙ ЗАКАЗ — TOBE FOOD",
    `№ ${o.number} от ${when}`,
    "",
    `Имя клиента: ${o.name}`,
    `Телефон: ${o.phone}`,
    `Тип получения: ${FULFILMENT_LABEL[o.fulfilment]}`,
    `Адрес: ${o.fulfilment === "delivery" ? o.address : "самовывоз"}`,
    "",
    "Список товаров и количество:",
    ...o.lines.map((l) => `• ${l.name} — ${l.qty} шт. × ${money(l.price)} = ${money(l.price * l.qty)}`),
    "",
    `Количество позиций: ${o.lines.reduce((n, l) => n + l.qty, 0)}`,
    o.deliveryFee ? `Доставка: ${money(o.deliveryFee)}` : null,
    `Общая сумма: ${money(o.total)}`,
    `Комментарий: ${o.comment || "нет"}`,
    `Способ оплаты: ${PAYMENT_LABEL[o.payment]}`,
  ]
    .filter((x) => x !== null)
    .join("\n");
}

export async function sendTelegram(text: string): Promise<{ state: "sent" | "failed" | "not_configured"; error?: string }> {
  if (!telegramConfigured()) return { state: "not_configured" };
  const base = process.env.TELEGRAM_API_BASE || "https://api.telegram.org";
  let error = "";
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(`${base}/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ chat_id: process.env.TELEGRAM_CHAT_ID, text: text.slice(0, 4096) }),
        signal: AbortSignal.timeout(7000),
      });
      const json = (await res.json().catch(() => null)) as { ok?: boolean; description?: string } | null;
      if (res.ok && json?.ok) return { state: "sent" };
      error = json?.description ?? `HTTP ${res.status}`;
      if (res.status < 500) break;
    } catch (e) {
      error = e instanceof Error ? e.message : "нет связи";
    }
  }
  console.error("Telegram:", error);
  return { state: "failed", error };
}
