"use client";
import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, Home, Percent, ShoppingBag, Trash2, User, UtensilsCrossed, X } from "lucide-react";
import { money } from "@/lib/pricing";
import { useStore } from "./store";
import { Photo, Stepper } from "./ui";

const nav = [
  { href: "/", label: "Главная", icon: Home },
  { href: "/menu", label: "Меню", icon: UtensilsCrossed },
  { href: "/promos", label: "Акции", icon: Percent },
  { href: "/account", label: "Кабинет", icon: User },
];

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { count, subtotal, setCartOpen, cartOpen, toasts, settings, ready } = useStore();

  useEffect(() => setCartOpen(false), [path, setCartOpen]);

  if (path.startsWith("/admin")) return <>{children}<Toasts toasts={toasts} /></>;

  return (
    <>
      <header className="sticky top-0 z-40 bg-coal text-white">
        <div className="wrap flex h-16 items-center justify-between gap-4">
          <Link href="/" className="font-display text-xl whitespace-nowrap">TOBE <span className="text-flame">FOOD</span></Link>
          <nav className="hidden gap-1 lg:flex" aria-label="Разделы">
            {[...nav, { href: "/contacts", label: "Контакты" }].map((n) => (
              <Link key={n.href} href={n.href} aria-current={path === n.href ? "page" : undefined} className="rounded-full px-4 py-2 font-semibold transition hover:bg-white/10 aria-[current]:bg-white aria-[current]:text-coal">
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/menu?favorites=1" className="grid size-11 place-items-center rounded-full hover:bg-white/10" aria-label="Избранное"><Heart size={22} /></Link>
            <button type="button" onClick={() => setCartOpen(true)} className="btn-flame min-h-11 px-4" aria-label={`Корзина, товаров: ${count}`}>
              <ShoppingBag size={20} />
              <span className="tabular-nums" data-testid="cart-count">{ready ? count : 0}</span>
            </button>
          </div>
        </div>
        {!settings.acceptingOrders && <p className="bg-butter py-2 text-center text-sm font-bold text-coal">Сейчас мы не принимаем онлайн-заказы</p>}
      </header>

      <main className="min-h-[60dvh]">{children}</main>

      <footer className="mt-16 bg-coal pt-10 pb-40 text-white/70 lg:pb-10">
        <div className="wrap flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-display text-2xl text-white">TOBE FOOD</p>
            <p>{settings.city}</p>
            {settings.phone && <a className="underline" href={`tel:${settings.phone.replace(/[^\d+]/g, "")}`}>{settings.phone}</a>}
          </div>
          <Link href="/contacts" className="underline">Адрес и контакты</Link>
        </div>
      </footer>

      {/* Нижняя панель на телефоне */}
      <div className="fixed inset-x-0 bottom-0 z-40 lg:hidden">
        {ready && count > 0 && path !== "/checkout" && (
          <button type="button" onClick={() => setCartOpen(true)} className="btn-flame mx-3 mb-2 w-[calc(100%-1.5rem)] animate-pop justify-between shadow-lg shadow-coal/30" data-testid="mobile-cart">
            <span>Корзина: {count}</span>
            <span>{money(subtotal)}</span>
          </button>
        )}
        <nav className="grid grid-cols-4 border-t border-coal/10 bg-white pb-[env(safe-area-inset-bottom)]" aria-label="Разделы">
          {nav.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} aria-current={path === href ? "page" : undefined} className="flex flex-col items-center gap-0.5 py-2 text-xs font-semibold text-smoke aria-[current]:text-ember">
              <Icon size={22} aria-hidden />
              {label}
            </Link>
          ))}
        </nav>
      </div>

      {cartOpen && <CartDrawer />}
      <Toasts toasts={toasts} />
    </>
  );
}

function Toasts({ toasts }: { toasts: { id: number; text: string; image?: string }[] }) {
  return (
    <div className="pointer-events-none fixed inset-x-3 top-20 z-[60] flex flex-col items-center gap-2 sm:left-auto sm:items-end" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className="flex max-w-sm animate-pop items-center gap-3 rounded-2xl bg-coal py-2 pr-5 pl-2 text-white shadow-2xl">
          {t.image ? <Photo src={t.image} alt="" width={96} className="size-11 rounded-xl" /> : <span className="size-2" />}
          <span className="py-1 text-sm font-semibold">{t.text}</span>
        </div>
      ))}
    </div>
  );
}

export function CartLines() {
  const { lines, setQty } = useStore();
  return (
    <ul className="divide-y divide-coal/10">
      {lines.map(({ product, qty, price }) => (
        <li key={product.id} className="flex gap-3 py-3">
          <Photo src={product.image} alt="" width={160} className="size-20 rounded-2xl" />
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <p className="font-bold leading-tight">{product.name}</p>
              <button type="button" onClick={() => setQty(product.id, 0)} className="-mt-1 grid size-9 shrink-0 place-items-center rounded-full text-smoke hover:bg-coal/5 hover:text-ember" aria-label={`Удалить ${product.name}`}>
                <Trash2 size={18} />
              </button>
            </div>
            <div className="mt-2 flex items-center justify-between gap-2">
              <Stepper value={qty} onChange={(v) => setQty(product.id, v)} label={product.name} />
              <span className="font-bold whitespace-nowrap">{money(price * qty)}</span>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

function CartDrawer() {
  const { lines, subtotal, setCartOpen, comment, setComment, settings } = useStore();
  const close = () => setCartOpen(false);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setCartOpen(false);
    window.addEventListener("keydown", esc);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", esc);
    };
  }, [setCartOpen]);

  const short = settings.minOrder - subtotal;
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-coal/60" onClick={close}>
      <aside className="flex h-dvh w-full max-w-md animate-slide flex-col bg-white" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Корзина">
        <div className="flex items-center justify-between border-b border-coal/10 px-4 py-3">
          <h2 className="text-2xl">Корзина</h2>
          <button type="button" autoFocus onClick={close} className="grid size-11 place-items-center rounded-full hover:bg-coal/5" aria-label="Закрыть корзину"><X /></button>
        </div>
        {lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
            <ShoppingBag size={48} className="text-flame" />
            <p>В корзине пока пусто. Начните с донера.</p>
            <Link href="/menu" onClick={close} className="btn-flame">Открыть меню</Link>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-4">
              <CartLines />
              <label className="mt-3 mb-4 block">
                <span className="label">Комментарий к заказу</span>
                <textarea className="field" rows={2} maxLength={500} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Например: без лука" />
              </label>
            </div>
            <div className="receipt">
              <div className="mb-3 flex justify-between text-lg"><span>Сумма заказа</span><span className="font-display" data-testid="drawer-total">{money(subtotal)}</span></div>
              {short > 0 ? (
                <p className="mb-2 text-sm text-ember">До минимального заказа не хватает {money(short)}</p>
              ) : null}
              <Link href="/checkout" onClick={close} aria-disabled={short > 0} className={`btn-flame w-full ${short > 0 ? "pointer-events-none opacity-50" : ""}`}>Оформить заказ</Link>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
