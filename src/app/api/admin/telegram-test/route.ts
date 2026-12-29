import { HttpError, route } from "@/lib/http";
import { sendTelegram } from "@/lib/telegram";

export const POST = route(
  async () => {
    const r = await sendTelegram("TOBE FOOD: тестовое сообщение. Заказы будут приходить в этот чат.");
    if (r.state === "not_configured") throw new HttpError(503, "Не заданы TELEGRAM_BOT_TOKEN и TELEGRAM_CHAT_ID.");
    if (r.state === "failed") throw new HttpError(502, `Telegram не принял сообщение: ${r.error}`);
  },
  { admin: true },
);
