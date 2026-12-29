import { randomUUID } from "node:crypto";
import { z } from "zod";
import { list, put, remove } from "@/lib/db";
import { body, HttpError, route } from "@/lib/http";

type Ctx = { params: Promise<{ table: string }> };

const image = z
  .string()
  .max(600)
  .refine((v) => v === "" || v.startsWith("https://") || v.startsWith("/api/images/"), "Фото: загрузите файл или укажите ссылку https://");
const price = z.number().int().min(0).max(1_000_000);

const schemas = {
  categories: z.object({
    id: z.string().optional(),
    name: z.string().trim().min(2, "Введите название категории.").max(40),
    sort: z.number().int(),
  }),
  products: z.object({
    id: z.string().optional(),
    categoryId: z.string().min(1, "Выберите категорию."),
    name: z.string().trim().min(2, "Введите название.").max(80),
    description: z.string().trim().max(400),
    ingredients: z.string().trim().max(400),
    price: price.min(1, "Укажите цену."),
    oldPrice: price.optional(),
    image,
    popular: z.boolean(),
    available: z.boolean(),
    sort: z.number().int(),
  }),
  promos: z.object({
    id: z.string().optional(),
    kind: z.enum(["day", "combo", "special", "discount"]),
    title: z.string().trim().min(2, "Введите заголовок акции.").max(100),
    text: z.string().trim().max(300),
    image,
    productId: z.string().optional(),
    discountPercent: z.number().int().min(0).max(90).optional(),
    weekday: z.number().int().min(0).max(6).optional(),
    active: z.boolean(),
  }),
};

async function tableOf(ctx: Ctx) {
  const { table } = await ctx.params;
  if (!Object.hasOwn(schemas, table)) throw new HttpError(404, "Не найдено.");
  return table as keyof typeof schemas;
}

export const POST = route<Ctx>(
  async (req, ctx) => {
    const table = await tableOf(ctx);
    const data = schemas[table].parse(await body(req));
    const row = { ...data, id: data.id || randomUUID() };
    await put(table, row as never);
    return { id: row.id };
  },
  { admin: true },
);

export const DELETE = route<Ctx>(
  async (req, ctx) => {
    const table = await tableOf(ctx);
    const id = new URL(req.url).searchParams.get("id");
    if (!id) throw new HttpError(400, "Не указан id.");
    if (table === "categories" && (await list("products")).some((p) => p.categoryId === id)) {
      throw new HttpError(409, "В категории есть блюда. Сначала перенесите или удалите их.");
    }
    await remove(table, id);
  },
  { admin: true },
);
