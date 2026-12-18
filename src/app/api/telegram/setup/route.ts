import { tg } from "@/lib/telegram";

// Visit /api/telegram/setup?key=ADMIN_KEY once after deploying to connect the bot.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const key = process.env.ADMIN_KEY;
  if (!key || url.searchParams.get("key") !== key) return new Response("forbidden", { status: 403 });
  if (!process.env.TELEGRAM_BOT_TOKEN) return Response.json({ ok: false, error: "TELEGRAM_BOT_TOKEN is not set" });
  const webhook = await tg("setWebhook", { url: `${url.origin}/api/telegram`, secret_token: key, allowed_updates: ["message", "callback_query"] });
  await tg("setMyCommands", {
    commands: [
      ["bookings", "Upcoming bookings"], ["allbookings", "Recent bookings, any status"], ["villas", "All villas"],
      ["addvilla", "Add a villa"], ["photos", "Choose villa for new photos"], ["edit", "Edit a villa"], ["help", "All commands"],
    ].map(([command, description]) => ({ command, description })),
  });
  return Response.json({ webhook });
}
