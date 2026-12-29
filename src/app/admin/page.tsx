"use client";
import { useCallback, useEffect, useState } from "react";
import { useStore } from "@/components/store";
import { api } from "./api";
import { Orders } from "./orders";
import { Categories, Products, Promos, SettingsForm } from "./editors";

type Session = { configured: boolean; loggedIn: boolean; system: { telegram: boolean; database: string; durable: boolean } | null };
const tabs = { orders: "Заказы", products: "Блюда", categories: "Категории", promos: "Акции", settings: "Настройки" } as const;

export default function AdminPage() {
  const { notify, refresh } = useStore();
  const [state, setState] = useState<Session | null>(null);
  const [tab, setTab] = useState<keyof typeof tabs>("orders");
  const [error, setError] = useState("");

  const load = useCallback(() => api<Session>("/api/admin/session").then(setState).catch((e) => setError(e.message)), []);
  useEffect(() => void load(), [load]);

  if (!state) return <p className="p-8">{error || "Загружаем…"}</p>;

  if (!state.loggedIn) {
    return (
      <form
        className="wrap max-w-sm space-y-4 py-16"
        onSubmit={async (e) => {
          e.preventDefault();
          setError("");
          const password = new FormData(e.currentTarget).get("password");
          try {
            await api("/api/admin/session", "POST", { password });
            await load();
          } catch (err) {
            setError((err as Error).message);
          }
        }}
      >
        <h1 className="title">Админ-панель</h1>
        {!state.configured && <p className="rounded-xl bg-butter p-4 text-sm">Вход отключён: задайте ADMIN_PASSWORD (от 8 символов) и SESSION_SECRET (от 32 символов) в .env.local и перезапустите сайт.</p>}
        <label className="block"><span className="label">Пароль</span><input className="field" type="password" name="password" autoComplete="current-password" required /></label>
        {error && <p role="alert" className="font-semibold text-ember">{error}</p>}
        <button className="btn-flame w-full" disabled={!state.configured}>Войти</button>
      </form>
    );
  }

  const sys = state.system!;
  return (
    <div className="min-h-dvh pb-16">
      <header className="bg-coal text-white">
        <div className="wrap flex flex-wrap items-center justify-between gap-2 py-3">
          <p className="font-display text-lg">TOBE <span className="text-flame">FOOD</span></p>
          <div className="flex gap-4 text-sm font-semibold">
            <a href="/" target="_blank" className="underline">Открыть сайт</a>
            <button type="button" className="underline" onClick={async () => { await api("/api/admin/session", "DELETE"); await load(); }}>Выйти</button>
          </div>
        </div>
        <nav className="wrap flex gap-1 overflow-x-auto pb-2">
          {(Object.keys(tabs) as (keyof typeof tabs)[]).map((t) => (
            <button key={t} type="button" onClick={() => setTab(t)} aria-pressed={tab === t} className="shrink-0 rounded-full px-4 py-2 font-bold aria-pressed:bg-flame aria-pressed:text-coal">{tabs[t]}</button>
          ))}
        </nav>
      </header>
      <div className="wrap pt-4">
        {!sys.durable && <Warn>База данных не подключена: на этом хостинге изменения и заказы не сохранятся. Заполните SUPABASE_URL и SUPABASE_SERVICE_ROLE_KEY.</Warn>}
        {!sys.telegram && <Warn>Telegram не настроен: заказы видны только здесь. Заполните TELEGRAM_BOT_TOKEN и TELEGRAM_CHAT_ID.</Warn>}
        {tab === "orders" && <Orders />}
        {tab === "products" && <Products onSaved={async () => { await refresh(); notify("Меню обновлено"); }} />}
        {tab === "categories" && <Categories onSaved={async () => { await refresh(); notify("Категории обновлены"); }} />}
        {tab === "promos" && <Promos onSaved={async () => { await refresh(); notify("Акции обновлены"); }} />}
        {tab === "settings" && <SettingsForm onSaved={async () => { await refresh(); notify("Настройки сохранены"); }} />}
      </div>
    </div>
  );
}

const Warn = ({ children }: { children: React.ReactNode }) => <p className="mb-3 rounded-xl bg-butter p-3 text-sm font-semibold">{children}</p>;
