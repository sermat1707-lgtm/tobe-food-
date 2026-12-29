import { z } from "zod";
import { get, list, put } from "@/lib/db";
import { body, HttpError, route } from "@/lib/http";
import { notify } from "@/lib/orders";
import { STATUSES } from "@/lib/types";

export const dynamic = "force-dynamic";

export const GET = route(
  async () => ({ orders: (await list("orders")).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 200) }),
  { admin: true },
);

export const PATCH = route(
  async (req) => {
    const { id, status, resend } = z
      .object({ id: z.string(), status: z.enum(STATUSES).optional(), resend: z.boolean().optional() })
      .parse(await body(req));
    const order = await get("orders", id);
    if (!order) throw new HttpError(404, "Заказ не найден.");
    if (status) await put("orders", { ...order, status });
    if (resend) await notify({ ...order, status: status ?? order.status });
  },
  { admin: true },
);
