import { photos } from "@/lib/db";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const p = await (await photos()).findOne({ _id: (await params).id });
  if (!p) return new Response("not found", { status: 404 });
  return new Response(new Uint8Array(p.data.buffer), {
    headers: { "content-type": p.type, "cache-control": "public, max-age=31536000, immutable" },
  });
}
