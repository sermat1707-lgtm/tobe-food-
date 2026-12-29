// Показывает id чатов, которые писали вашему боту.
import { readFileSync, existsSync } from "node:fs";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const token = process.env.TELEGRAM_BOT_TOKEN;
if (!token) {
  console.error("Сначала впишите TELEGRAM_BOT_TOKEN в .env.local");
  process.exit(1);
}
const res = await fetch(`https://api.telegram.org/bot${token}/getUpdates`);
const json = await res.json();
if (!json.ok) {
  console.error("Telegram ответил ошибкой:", json.description);
  process.exit(1);
}
const chats = new Map();
for (const u of json.result) {
  const chat = u.message?.chat ?? u.my_chat_member?.chat ?? u.channel_post?.chat;
  if (chat) chats.set(chat.id, chat.title ?? chat.first_name ?? chat.username);
}
if (!chats.size) console.log("Сообщений нет. Напишите боту /start и запустите команду ещё раз.");
for (const [id, name] of chats) console.log(`TELEGRAM_CHAT_ID=${id}   (${name})`);
