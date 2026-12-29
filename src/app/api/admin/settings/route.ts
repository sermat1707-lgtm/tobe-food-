import { z } from "zod";
import { put } from "@/lib/db";
import { body, route } from "@/lib/http";

const link = z.string().trim().max(300).refine((v) => v === "" || v.startsWith("https://"), "Ссылка должна начинаться с https://");
const amount = z.number().int().min(0).max(1_000_000);

const schema = z.object({
  name: z.string().trim().min(1).max(60),
  city: z.string().trim().max(100),
  address: z.string().trim().max(200),
  phone: z.string().trim().max(30),
  hours: z.string().trim().max(100),
  whatsapp: link,
  instagram: link,
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  deliveryFee: amount,
  freeDeliveryFrom: amount,
  minOrder: amount,
  acceptingOrders: z.boolean(),
  about: z.string().trim().max(600),
});

export const POST = route(async (req) => put("settings", { id: "main", ...schema.parse(await body(req)) }), { admin: true });
