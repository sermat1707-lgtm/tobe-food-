import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { DATA_DIR, storageIsDurable, supabase } from "@/lib/db";
import { HttpError, route } from "@/lib/http";

// Тип определяем по содержимому файла, а не по имени.
function detect(b: Buffer) {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return ["jpg", "image/jpeg"] as const;
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return ["png", "image/png"] as const;
  if (b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") return ["webp", "image/webp"] as const;
  return null;
}

export const POST = route(
  async (req) => {
    const file = (await req.formData()).get("file");
    if (!(file instanceof File)) throw new HttpError(400, "Выберите файл.");
    if (file.size > 4 * 1024 * 1024) throw new HttpError(413, "Фото должно быть не больше 4 МБ.");
    const buf = Buffer.from(await file.arrayBuffer());
    const type = detect(buf);
    if (!type) throw new HttpError(415, "Подойдут только JPG, PNG или WEBP.");
    const name = `${randomUUID()}.${type[0]}`;
    const sb = supabase();
    if (sb) {
      const { error } = await sb.storage.from("menu").upload(name, buf, { contentType: type[1], cacheControl: "31536000" });
      if (error) throw new Error(`Supabase Storage: ${error.message}`);
      return { url: sb.storage.from("menu").getPublicUrl(name).data.publicUrl };
    }
    if (!storageIsDurable()) throw new HttpError(503, "Для загрузки фото подключите Supabase.");
    const dir = path.join(DATA_DIR, "uploads");
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, name), buf);
    return { url: `/api/images/${name}` };
  },
  { admin: true },
);
