import { session } from "@/lib/auth";
import { list } from "@/lib/db";
import { HttpError, route } from "@/lib/http";

export const GET = route(async () => {
  const userId = await session("user");
  if (!userId) throw new HttpError(401, "Войдите в кабинет.");
  const orders = (await list("orders"))
    .filter((o) => o.userId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 20)
    .map(({ userId: _u, telegram: _t, telegramError: _e, ...o }) => o);
  return { orders };
});
