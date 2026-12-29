import { z } from "zod";
import { endSession, hashPassword, session, startSession, verifyPassword } from "@/lib/auth";
import { get, insert } from "@/lib/db";
import { body, HttpError, rateLimit, route } from "@/lib/http";
import { normalizePhone } from "@/lib/pricing";

type Ctx = { params: Promise<{ action: string }> };

const credentials = z.object({
  phone: z.string(),
  password: z.string().min(8, "Пароль — минимум 8 символов.").max(100),
  name: z.string().trim().max(60).optional(),
});

export const GET = route<Ctx>(async () => {
  const id = process.env.SESSION_SECRET ? await session("user") : null;
  const user = id ? await get("users", id) : null;
  return { user: user ? { name: user.name, phone: user.phone } : null };
});

export const POST = route<Ctx>(async (req, { params }) => {
  const { action } = await params;
  if (action === "logout") {
    await endSession("user");
    return { ok: true };
  }
  if (action !== "login" && action !== "register") throw new HttpError(404, "Не найдено.");
  rateLimit(req, "auth", 10, 10 * 60_000);
  const data = credentials.parse(await body(req));
  const phone = normalizePhone(data.phone);
  if (!phone) throw new HttpError(400, "Введите номер в формате +7 7XX XXX XX XX.");

  if (action === "register") {
    if (!data.name || data.name.length < 2) throw new HttpError(400, "Укажите имя.");
    const user = { id: phone, phone, name: data.name, passwordHash: await hashPassword(data.password) };
    if (!(await insert("users", user))) throw new HttpError(409, "Этот номер уже зарегистрирован. Войдите.");
    await startSession("user", phone);
    return { user: { name: user.name, phone } };
  }

  const user = await get("users", phone);
  if (!user || !(await verifyPassword(data.password, user.passwordHash))) {
    throw new HttpError(401, "Неверный номер или пароль.");
  }
  await startSession("user", phone);
  return { user: { name: user.name, phone } };
});
