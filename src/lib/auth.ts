import "server-only";
import { createHash, createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";

const scryptAsync = promisify(scrypt) as (p: string, s: string, n: number) => Promise<Buffer>;

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("Задайте SESSION_SECRET (минимум 32 символа) в переменных окружения.");
  return s;
}

const sign = (value: string) => createHmac("sha256", secret()).update(value).digest("base64url");

export function safeEqual(a: string, b: string) {
  const h = (x: string) => createHash("sha256").update(x).digest();
  return timingSafeEqual(h(a), h(b));
}

type Role = "admin" | "user";
const COOKIE: Record<Role, string> = { admin: "tobe_admin", user: "tobe_user" };
const TTL: Record<Role, number> = { admin: 60 * 60 * 12, user: 60 * 60 * 24 * 60 };

// Смена ADMIN_PASSWORD завершает все сессии администратора.
const version = (role: Role) => (role === "admin" ? sign(`pw:${process.env.ADMIN_PASSWORD ?? ""}`).slice(0, 12) : "u");

export async function startSession(role: Role, subject: string) {
  const body = Buffer.from(
    JSON.stringify({ r: role, s: subject, v: version(role), e: Date.now() + TTL[role] * 1000 }),
  ).toString("base64url");
  (await cookies()).set(COOKIE[role], `${body}.${sign(body)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && process.env.ALLOW_INSECURE_COOKIES !== "true",
    path: "/",
    maxAge: TTL[role],
  });
}

export async function endSession(role: Role) {
  (await cookies()).delete(COOKIE[role]);
}

export async function session(role: Role): Promise<string | null> {
  const raw = (await cookies()).get(COOKIE[role])?.value;
  if (!raw) return null;
  const [body, mac] = raw.split(".");
  if (!body || !mac || !safeEqual(mac, sign(body))) return null;
  const data = JSON.parse(Buffer.from(body, "base64url").toString());
  return data.r === role && data.e > Date.now() && data.v === version(role) ? (data.s as string) : null;
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${(await scryptAsync(password, salt, 64)).toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  return safeEqual((await scryptAsync(password, salt, 64)).toString("hex"), hash);
}
