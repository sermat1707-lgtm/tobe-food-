export type Category = { id: string; name: string; sort: number };

export type Product = {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  ingredients: string;
  price: number;
  oldPrice?: number;
  image: string;
  popular: boolean;
  available: boolean;
  sort: number;
};

export type PromoKind = "day" | "combo" | "special" | "discount";

export type Promo = {
  id: string;
  kind: PromoKind;
  title: string;
  text: string;
  image: string;
  /** Блюдо, на которое действует скидка или которое добавляется кнопкой */
  productId?: string;
  discountPercent?: number;
  /** 0 — воскресенье … 6 — суббота. Пусто — каждый день */
  weekday?: number;
  active: boolean;
};

export type Settings = {
  name: string;
  city: string;
  address: string;
  phone: string;
  hours: string;
  whatsapp: string;
  instagram: string;
  lat: number;
  lng: number;
  deliveryFee: number;
  freeDeliveryFrom: number;
  minOrder: number;
  acceptingOrders: boolean;
  about: string;
};

export type Catalog = {
  categories: Category[];
  products: Product[];
  promos: Promo[];
  settings: Settings;
};

export const STATUSES = ["new", "cooking", "ready", "delivered", "cancelled"] as const;
export type OrderStatus = (typeof STATUSES)[number];
export const STATUS_LABEL: Record<OrderStatus, string> = {
  new: "Новый",
  cooking: "Готовится",
  ready: "Готов",
  delivered: "Доставлен",
  cancelled: "Отменён",
};

export type Fulfilment = "delivery" | "pickup";
export const FULFILMENT_LABEL: Record<Fulfilment, string> = { delivery: "Доставка", pickup: "Самовывоз" };

export const PAYMENTS = ["cash", "kaspi", "card"] as const;
export type Payment = (typeof PAYMENTS)[number];
export const PAYMENT_LABEL: Record<Payment, string> = {
  cash: "Наличными при получении",
  kaspi: "Kaspi перевод",
  card: "Картой при получении",
};

export type OrderLine = { productId: string; name: string; price: number; qty: number };

export type Order = {
  id: string;
  number: string;
  accessKey: string;
  userId: string | null;
  name: string;
  phone: string;
  fulfilment: Fulfilment;
  address: string;
  payment: Payment;
  comment: string;
  lines: OrderLine[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  status: OrderStatus;
  telegram: "sent" | "failed" | "not_configured" | "pending";
  telegramError?: string;
  createdAt: string;
};

export type User = { id: string; name: string; phone: string; passwordHash: string };
