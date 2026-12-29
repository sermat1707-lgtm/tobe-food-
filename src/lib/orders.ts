import "server-only";
import { randomBytes, randomInt } from "node:crypto";
import { z } from "zod";
import { get, getCatalog, insert, put, storageIsDurable } from "./db";
import { HttpError } from "./http";
import { deliveryFeeFor, money, normalizePhone, priceOf } from "./pricing";
import { orderMessage, sendTelegram } from "./telegram";
import { PAYMENTS, type Order, type OrderLine } from "./types";

export const orderInput = z
  .object({
    requestId: z.uuid(),
    name: z.string().trim().min(2, "Укажите имя.").max(60),
    phone: z.string().transform((v, ctx) => {
      const p = normalizePhone(v);
      if (!p) ctx.addIssue({ code: "custom", message: "Введите номер в формате +7 7XX XXX XX XX." });
      return p ?? "";
    }),
    fulfilment: z.enum(["delivery", "pickup"]),
    address: z.string().trim().max(300).default(""),
    payment: z.enum(PAYMENTS),
    comment: z.string().trim().max(500).default(""),
    items: z
      .array(z.object({ productId: z.string(), qty: z.number().int().min(1).max(50) }))
      .min(1, "Корзина пуста.")
      .max(60),
    expectedTotal: z.number().int(),
  })
  .refine((o) => o.fulfilment === "pickup" || o.address.length >= 5, { message: "Укажите адрес доставки." });

export async function createOrder(input: z.infer<typeof orderInput>, userId: string | null): Promise<Order> {
  if (!storageIsDurable()) throw new HttpError(503, "Приём заказов ещё не настроен. Позвоните нам.");

  // Повторное нажатие или повтор запроса не создаёт второй заказ.
  const existing = await get("orders", input.requestId);
  if (existing) return existing;

  const { products, promos, settings } = await getCatalog();
  if (!settings.acceptingOrders) throw new HttpError(409, "Сейчас заказы не принимаются.");

  // Цены берём только с сервера, присланным из браузера не доверяем.
  const qty = new Map<string, number>();
  for (const i of input.items) qty.set(i.productId, (qty.get(i.productId) ?? 0) + i.qty);
  const lines: OrderLine[] = [...qty].map(([productId, n]) => {
    const p = products.find((x) => x.id === productId);
    if (!p || !p.available) throw new HttpError(409, "Одно из блюд уже недоступно. Обновили корзину.", "catalog_changed");
    return { productId, name: p.name, price: priceOf(p, promos).price, qty: n };
  });

  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
  if (subtotal < settings.minOrder) throw new HttpError(400, `Минимальный заказ — ${money(settings.minOrder)}.`);
  const deliveryFee = deliveryFeeFor(settings, input.fulfilment, subtotal);
  const total = subtotal + deliveryFee;
  if (total !== input.expectedTotal) {
    throw new HttpError(409, "Цены изменились. Проверьте новую сумму и отправьте ещё раз.", "catalog_changed");
  }

  const order: Order = {
    id: input.requestId,
    number: `${randomInt(100, 1000)}-${randomInt(100, 1000)}`,
    accessKey: randomBytes(18).toString("base64url"),
    userId,
    name: input.name,
    phone: input.phone,
    fulfilment: input.fulfilment,
    address: input.fulfilment === "delivery" ? input.address : "",
    payment: input.payment,
    comment: input.comment,
    lines,
    subtotal,
    deliveryFee,
    total,
    status: "new",
    telegram: "pending",
    createdAt: new Date().toISOString(),
  };
  // Сначала сохраняем, потом уведомляем: заказ не потеряется, даже если Telegram недоступен.
  if (!(await insert("orders", order))) return (await get("orders", order.id))!;
  return notify(order);
}

export async function notify(order: Order): Promise<Order> {
  const result = await sendTelegram(orderMessage(order));
  const fresh = (await get("orders", order.id)) ?? order;
  const updated: Order = { ...fresh, telegram: result.state, telegramError: result.error };
  await put("orders", updated);
  return updated;
}

/** То, что видит покупатель: без служебных полей. */
export function publicOrder({ accessKey: _a, userId: _u, telegramError: _e, ...o }: Order) {
  return o;
}
