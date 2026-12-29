// Общая логика цен: одна и та же на сайте и на сервере.
import type { Product, Promo, Settings, Fulfilment } from "./types";

export const money = (n: number) => `${new Intl.NumberFormat("ru-RU").format(n)} ₸`;

/** День недели по времени Казахстана */
export function todayInKz(now = new Date()): number {
  const day = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Almaty", weekday: "short" }).format(now);
  return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(day);
}

export const isPromoLive = (p: Promo, day = todayInKz()) => p.active && (p.weekday == null || p.weekday === day);

export function priceOf(product: Product, promos: Promo[], day = todayInKz()) {
  const percent = Math.max(
    0,
    ...promos
      .filter((p) => p.productId === product.id && isPromoLive(p, day))
      .map((p) => p.discountPercent ?? 0),
  );
  if (!percent) return { price: product.price, oldPrice: product.oldPrice, percent: 0 };
  return { price: Math.round((product.price * (100 - percent)) / 100 / 10) * 10, oldPrice: product.price, percent };
}

export function deliveryFeeFor(settings: Settings, fulfilment: Fulfilment, subtotal: number) {
  if (fulfilment !== "delivery") return 0;
  if (settings.freeDeliveryFrom > 0 && subtotal >= settings.freeDeliveryFrom) return 0;
  return settings.deliveryFee;
}

/** Приводит казахстанский номер к виду +77XXXXXXXXX или возвращает null */
export function normalizePhone(raw: string): string | null {
  let d = raw.replace(/\D/g, "");
  if (d.length === 11 && (d[0] === "8" || d[0] === "7")) d = d.slice(1);
  if (d.length !== 10 || d[0] !== "7") return null;
  return `+7${d}`;
}

export function imageSrc(url: string, width = 640) {
  if (url.startsWith("https://images.unsplash.com/")) {
    return `${url.split("?")[0]}?auto=format&fit=crop&q=70&w=${width}`;
  }
  return url || "/placeholder.svg";
}
