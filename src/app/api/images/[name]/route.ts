import { promises as fs } from "node:fs";
import path from "node:path";
import { DATA_DIR } from "@/lib/db";

const types: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const match = /^[0-9a-f-]{36}\.(jpg|png|webp)$/.exec(name);
  if (!match) return new Response(null, { status: 404 });
  try {
    const file = await fs.readFile(path.join(DATA_DIR, "uploads", name));
    return new Response(new Uint8Array(file), {
      headers: { "content-type": types[match[1]!]!, "cache-control": "public, max-age=31536000, immutable" },
    });
  } catch {
    return new Response(null, { status: 404 });
  }
}
