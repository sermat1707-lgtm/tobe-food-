import "server-only";
import { NextResponse } from "next/server";
import { z } from "zod";
import { session } from "./auth";

export class HttpError extends Error {
  constructor(public status: number, message: string, public code?: string) {
    super(message);
  }
}

// Ограничение частоты в памяти процесса (на каждом экземпляре сервера своё).
const hits = new Map<string, number[]>();
export function rateLimit(req: Request, bucket: string, max: number, windowMs: number) {
  const ip = req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const key = `${bucket}:${ip}`;
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) throw new HttpError(429, "Слишком много попыток. Подождите несколько минут.");
  recent.push(now);
  if (hits.size > 5000) hits.clear();
  hits.set(key, recent);
}

/** Обёртка маршрутов: защита от чужих сайтов и понятные ошибки на русском. */
export function route<C>(handler: (req: Request, ctx: C) => Promise<unknown>, opts: { admin?: boolean } = {}) {
  return async (req: Request, ctx: C) => {
    try {
      if (req.method !== "GET") {
        const origin = req.headers.get("origin");
        const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
        if (origin && new URL(origin).host !== host) throw new HttpError(403, "Запрос отклонён.");
      }
      if (opts.admin && !(await session("admin"))) throw new HttpError(401, "Войдите в админ-панель.");
      return NextResponse.json((await handler(req, ctx)) ?? { ok: true });
    } catch (e) {
      if (e instanceof HttpError) return NextResponse.json({ error: e.message, code: e.code }, { status: e.status });
      if (e instanceof z.ZodError) {
        return NextResponse.json({ error: e.issues[0]?.message ?? "Проверьте заполнение полей." }, { status: 400 });
      }
      console.error(e);
      return NextResponse.json({ error: "Ошибка на сервере. Попробуйте ещё раз." }, { status: 500 });
    }
  };
}

export async function body(req: Request) {
  if (!req.headers.get("content-type")?.includes("application/json")) throw new HttpError(415, "Ожидается JSON.");
  return req.json().catch(() => {
    throw new HttpError(400, "Некорректный запрос.");
  });
}
