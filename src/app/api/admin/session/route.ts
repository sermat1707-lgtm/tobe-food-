import { z } from "zod";
import { endSession, safeEqual, session, startSession } from "@/lib/auth";
import { supabase, storageIsDurable } from "@/lib/db";
import { body, HttpError, rateLimit, route } from "@/lib/http";
import { telegramConfigured } from "@/lib/telegram";

const configured = () =>
  (process.env.ADMIN_PASSWORD?.length ?? 0) >= 8 && (process.env.SESSION_SECRET?.length ?? 0) >= 32;

export const GET = route(async () => {
  const ok = configured() && Boolean(await session("admin"));
  return {
    configured: configured(),
    loggedIn: ok,
    system: ok
      ? { telegram: telegramConfigured(), database: supabase() ? "supabase" : "files", durable: storageIsDurable() }
      : null,
  };
});

export const POST = route(async (req) => {
  rateLimit(req, "admin", 6, 15 * 60_000);
  if (!configured()) throw new HttpError(503, "Задайте ADMIN_PASSWORD и SESSION_SECRET в .env.local и перезапустите сайт.");
  const { password } = z.object({ password: z.string().max(200) }).parse(await body(req));
  if (!safeEqual(password, process.env.ADMIN_PASSWORD!)) throw new HttpError(401, "Неверный пароль.");
  await startSession("admin", "owner");
});

export const DELETE = route(async () => endSession("admin"));
