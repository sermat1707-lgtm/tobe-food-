import { getCatalog } from "@/lib/db";
import { route } from "@/lib/http";

export const dynamic = "force-dynamic";
export const GET = route(async () => getCatalog());
