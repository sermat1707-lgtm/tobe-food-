import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { promises as fs } from "node:fs";
import path from "node:path";
import { seedCategories, seedProducts, seedPromos, seedSettings } from "./seed";
import type { Catalog, Category, Order, Product, Promo, Settings, User } from "./types";

type Tables = {
  categories: Category;
  products: Product;
  promos: Promo;
  settings: Settings & { id: string };
  users: User;
  orders: Order;
};
export type Table = keyof Tables;

let client: SupabaseClient | null = null;
export function supabase() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return (client ??= createClient(url, key, { auth: { persistSession: false } }));
}

/** Без Supabase на Vercel файлы не сохраняются — честно отказываемся писать. */
export const storageIsDurable = () => Boolean(supabase()) || !process.env.VERCEL;

export const DATA_DIR = path.join(process.cwd(), ".data");

const seeds: Partial<Record<Table, { id: string }[]>> = {
  categories: seedCategories,
  products: seedProducts,
  promos: seedPromos,
  settings: [{ id: "main", ...seedSettings }],
};

// ---- Локальное файловое хранилище (по умолчанию) ----
let queue: Promise<unknown> = Promise.resolve();
function locked<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn, fn);
  queue = run.catch(() => undefined);
  return run;
}
async function readFile<T>(table: Table): Promise<T[]> {
  try {
    return JSON.parse(await fs.readFile(path.join(DATA_DIR, `${table}.json`), "utf8"));
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
    return structuredClone((seeds[table] ?? []) as T[]);
  }
}
async function writeFile(table: Table, rows: unknown[]) {
  if (!storageIsDurable()) throw new Error("Не настроена база данных (SUPABASE_URL).");
  await fs.mkdir(DATA_DIR, { recursive: true });
  const file = path.join(DATA_DIR, `${table}.json`);
  await fs.writeFile(`${file}.tmp`, JSON.stringify(rows, null, 2));
  await fs.rename(`${file}.tmp`, file);
}

// ---- Supabase ----
function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(`Supabase: ${res.error.message}`);
  return res.data;
}
const seeded = new Set<Table>();
async function ensureSeed(sb: SupabaseClient, table: Table) {
  const rows = seeds[table];
  if (!rows || seeded.has(table)) return;
  // Маркер нужен, чтобы удалённое владельцем меню не появилось снова.
  const marker = `seeded:${table}`;
  const found = check(await sb.from("settings").select("id").eq("id", marker));
  if (!found?.length) {
    check(await sb.from(table).upsert(rows.map((r) => ({ id: r.id, data: r })), { onConflict: "id", ignoreDuplicates: true }));
    check(await sb.from("settings").upsert({ id: marker, data: {} }));
  }
  seeded.add(table);
}

export async function list<K extends Table>(table: K): Promise<Tables[K][]> {
  const sb = supabase();
  if (!sb) return readFile<Tables[K]>(table);
  await ensureSeed(sb, table);
  const rows = check(await sb.from(table).select("data").order("created_at", { ascending: false }).limit(1000));
  return (rows ?? []).map((r) => r.data as Tables[K]);
}

export async function get<K extends Table>(table: K, id: string): Promise<Tables[K] | null> {
  const sb = supabase();
  if (!sb) return (await readFile<Tables[K]>(table)).find((r) => (r as { id: string }).id === id) ?? null;
  await ensureSeed(sb, table);
  const row = check(await sb.from(table).select("data").eq("id", id).maybeSingle());
  return (row?.data as Tables[K]) ?? null;
}

/** Возвращает false, если запись с таким id уже есть. */
export async function insert<K extends Table>(table: K, row: Tables[K] & { id: string }): Promise<boolean> {
  const sb = supabase();
  if (sb) {
    await ensureSeed(sb, table);
    const { error } = await sb.from(table).insert({ id: row.id, data: row });
    if (error?.code === "23505") return false;
    if (error) throw new Error(`Supabase: ${error.message}`);
    return true;
  }
  return locked(async () => {
    const rows = await readFile<{ id: string }>(table);
    if (rows.some((r) => r.id === row.id)) return false;
    await writeFile(table, [row, ...rows]);
    return true;
  });
}

export async function put<K extends Table>(table: K, row: Tables[K] & { id: string }) {
  const sb = supabase();
  if (sb) {
    await ensureSeed(sb, table);
    check(await sb.from(table).upsert({ id: row.id, data: row }));
    return;
  }
  await locked(async () => {
    const rows = await readFile<{ id: string }>(table);
    const i = rows.findIndex((r) => r.id === row.id);
    if (i === -1) rows.push(row);
    else rows[i] = row;
    await writeFile(table, rows);
  });
}

export async function remove(table: Table, id: string) {
  const sb = supabase();
  if (sb) {
    await ensureSeed(sb, table);
    check(await sb.from(table).delete().eq("id", id));
    return;
  }
  await locked(async () => {
    const rows = await readFile<{ id: string }>(table);
    await writeFile(table, rows.filter((r) => r.id !== id));
  });
}

export async function getSettings(): Promise<Settings> {
  const row = await get("settings", "main");
  return { ...seedSettings, ...row };
}

export async function getCatalog(): Promise<Catalog> {
  const [categories, products, promos, settings] = await Promise.all([
    list("categories"),
    list("products"),
    list("promos"),
    getSettings(),
  ]);
  const bySort = (a: { sort: number }, b: { sort: number }) => a.sort - b.sort;
  return { categories: categories.sort(bySort), products: products.sort(bySort), promos, settings };
}
