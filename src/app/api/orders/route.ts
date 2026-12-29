import { session } from "@/lib/auth";
import { body, rateLimit, route } from "@/lib/http";
import { createOrder, orderInput } from "@/lib/orders";

export const POST = route(async (req) => {
  rateLimit(req, "order", 30, 10 * 60_000); // у мобильных операторов один IP на многих
  const input = orderInput.parse(await body(req));
  const userId = process.env.SESSION_SECRET ? await session("user") : null;
  const order = await createOrder(input, userId);
  return { id: order.id, key: order.accessKey };
});
