import { handleUpdate } from "@/lib/telegram";

export async function POST(req: Request) {
  if (req.headers.get("x-telegram-bot-api-secret-token") !== process.env.ADMIN_KEY) return new Response("forbidden", { status: 403 });
  try {
    await handleUpdate(await req.json());
  } catch (e) {
    console.error(e); // always 200 so Telegram doesn't retry a failing update forever
  }
  return Response.json({ ok: true });
}
