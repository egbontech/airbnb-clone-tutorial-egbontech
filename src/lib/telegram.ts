import { admins, Binary, bookings, newId, photos, villas, type Booking, type BookingStatus, type Villa } from "./db";
import { money } from "./config";

const TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const API = `https://api.telegram.org/bot${TOKEN}`;

type Button = { text: string; callback_data: string };
export async function tg(method: string, body: object) {
  const res = await fetch(`${API}/${method}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const json = await res.json();
  if (!json.ok) console.error("telegram", method, json.description);
  return json;
}
const esc = (s: string | number) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const send = (chat_id: number | string, text: string, buttons?: Button[][]) =>
  tg("sendMessage", { chat_id, text, parse_mode: "HTML", disable_web_page_preview: true, ...(buttons && { reply_markup: { inline_keyboard: buttons } }) });

export async function adminIds(): Promise<string[]> {
  const env = (process.env.TELEGRAM_ADMIN_IDS || "").split(",").map((s) => s.trim()).filter(Boolean);
  const stored = (await (await admins()).find().toArray()).map((a) => a._id);
  return [...new Set([...env, ...stored])];
}

const bookingButtons = (b: Booking): Button[][] | undefined =>
  b.status === "pending" ? [[{ text: "✅ Confirm", callback_data: `confirm:${b._id}` }, { text: "✖️ Decline", callback_data: `decline:${b._id}` }]] : undefined;

const STATUS_ICON: Record<BookingStatus, string> = { pending: "🕓", confirmed: "✅", declined: "✖️", cancelled: "🚫" };
const bookingText = (b: Booking) =>
  `${STATUS_ICON[b.status]} <b>${esc(b.villaName)}</b> · ${b.status.toUpperCase()}\n` +
  `📅 ${b.checkIn} → ${b.checkOut} (${b.nights} night${b.nights > 1 ? "s" : ""})\n` +
  `👤 ${esc(b.name)} · ${b.guests} guest${b.guests > 1 ? "s" : ""}\n📞 ${esc(b.phone)}\n✉️ ${esc(b.email)}\n` +
  `💰 ${money(b.total)}${b.tax ? ` (incl. ${money(b.tax)} tax)` : ""}${b.notes ? `\n📝 ${esc(b.notes)}` : ""}\n🔖 <code>${b._id}</code>`;

const villaText = (v: Villa) =>
  `<b>${esc(v.name)}</b>${v.hidden ? " (hidden)" : ""} · <code>${v._id}</code>\n📍 ${esc(v.location)}\n` +
  `💰 ${money(v.price)}/night · 👥 ${v.guests} · 🛏 ${v.bedrooms} · 🛁 ${v.bathrooms} · 🖼 ${v.photos.length} photos`;

export async function notifyNewBooking(b: Booking) {
  if (!TOKEN) return;
  for (const id of await adminIds()) await send(id, `🔔 <b>New booking request</b>\n\n${bookingText(b)}`, bookingButtons(b));
}

const HELP = `<b>Villa manager</b>

<b>View</b>
/bookings — upcoming bookings
/allbookings — last 30 bookings, any status
/villas — all villas

<b>Add a villa</b>
<code>/addvilla Name | Location | Price per night | Max guests | Bedrooms | Bathrooms | Description</code>
Then just send photos (one or an album) — they attach to the villa you're editing.

<b>Edit</b>
/photos ID — choose which villa new photos go to
/edit ID field value — fields: name, location, price, guests, bedrooms, bathrooms, description, amenities (comma separated), rules (separated by ;)
/clearphotos ID — remove all photos
/hide ID · /show ID — hide/show on the website
/delete ID — delete a villa

<b>Bookings</b>
/cancel BOOKING_ID — cancel a booking (frees the dates)`;

const NUM_FIELDS = ["price", "guests", "bedrooms", "bathrooms"] as const;
const TEXT_FIELDS = ["name", "location", "description"] as const;

/* eslint-disable @typescript-eslint/no-explicit-any */
export async function handleUpdate(u: any) {
  if (u.callback_query) return onCallback(u.callback_query);
  const m = u.message;
  if (!m?.chat) return;
  const chat = String(m.chat.id);
  const text: string = m.text ?? m.caption ?? "";
  const [cmdRaw, ...rest] = text.trim().split(/\s+/);
  const cmd = cmdRaw?.split("@")[0].toLowerCase();
  const arg = text.trim().slice(cmdRaw?.length ?? 0).trim();

  if (cmd === "/login") {
    const key = process.env.ADMIN_KEY;
    if (!key || arg !== key) return send(chat, "Wrong key.");
    await (await admins()).updateOne({ _id: chat }, { $setOnInsert: { _id: chat } }, { upsert: true });
    return send(chat, "✅ You're now an admin. You'll get every new booking here.\n\n" + HELP);
  }
  if (!(await adminIds()).includes(chat)) return send(chat, `This bot is private.\nOwner? Send <code>/login YOUR_ADMIN_KEY</code>`);

  if (m.photo) return addPhoto(chat, m, text.trim());

  const V = await villas(), B = await bookings();
  switch (cmd) {
    case "/start": case "/help": return send(chat, HELP);
    case "/villas": {
      const list = await V.find().sort({ createdAt: 1 }).toArray();
      return send(chat, list.length ? list.map(villaText).join("\n\n") : "No villas yet. Use /addvilla.");
    }
    case "/bookings": case "/allbookings": {
      const today = new Date().toISOString().slice(0, 10);
      const list = cmd === "/bookings"
        ? await B.find({ status: { $in: ["pending", "confirmed"] }, checkOut: { $gte: today } }).sort({ checkIn: 1 }).limit(30).toArray()
        : await B.find().sort({ createdAt: -1 }).limit(30).toArray();
      if (!list.length) return send(chat, "No bookings.");
      for (const b of list) await send(chat, bookingText(b), bookingButtons(b));
      return;
    }
    case "/addvilla": {
      const p = arg.split("|").map((s) => s.trim());
      const [name, location, price, guests, bedrooms, bathrooms, ...desc] = p;
      const nums = [price, guests, bedrooms, bathrooms].map((n) => Number(String(n).replace(/[^\d.]/g, "")));
      if (!name || !location || nums.some((n) => !(n > 0))) return send(chat, "Format:\n<code>/addvilla Name | Location | Price | Guests | Bedrooms | Bathrooms | Description</code>");
      const v: Villa = { _id: newId(), name, location, price: nums[0], guests: nums[1], bedrooms: nums[2], bathrooms: nums[3], description: desc.join(" | "), amenities: [], photos: [], createdAt: new Date() };
      await V.insertOne(v);
      await (await admins()).updateOne({ _id: chat }, { $set: { activeVilla: v._id } }, { upsert: true });
      return send(chat, `✅ Villa created\n\n${villaText(v)}\n\n📸 Now send photos — they'll be added to this villa.\nAdd amenities: <code>/edit ${v._id} amenities Private pool, Wi-Fi, Chef</code>`);
    }
    case "/photos": {
      const v = await V.findOne({ _id: rest[0] });
      if (!v) return send(chat, "Villa not found. See /villas");
      await (await admins()).updateOne({ _id: chat }, { $set: { activeVilla: v._id } }, { upsert: true });
      return send(chat, `📸 Send photos now — they'll be added to <b>${esc(v.name)}</b>.`);
    }
    case "/edit": {
      const [id, field, ...val] = rest;
      const value = val.join(" ");
      let set: Partial<Villa>;
      if ((NUM_FIELDS as readonly string[]).includes(field) && Number(value) > 0) set = { [field]: Number(value) };
      else if ((TEXT_FIELDS as readonly string[]).includes(field) && value) set = { [field]: value };
      else if (field === "rules") set = { rules: value.split(";").map((s) => s.trim()).filter(Boolean) };
      else if (field === "amenities") set = { amenities: value.split(",").map((s) => s.trim()).filter(Boolean) };
      else return send(chat, "Usage: <code>/edit ID field value</code>\nFields: name, location, price, guests, bedrooms, bathrooms, description, amenities, rules");
      const r = await V.findOneAndUpdate({ _id: id }, { $set: set }, { returnDocument: "after" });
      return send(chat, r ? `✅ Updated\n\n${villaText(r)}` : "Villa not found.");
    }
    case "/hide": case "/show": {
      const r = await V.findOneAndUpdate({ _id: rest[0] }, { $set: { hidden: cmd === "/hide" } }, { returnDocument: "after" });
      return send(chat, r ? `✅ ${villaText(r)}` : "Villa not found.");
    }
    case "/clearphotos": {
      const r = await V.findOneAndUpdate({ _id: rest[0] }, { $set: { photos: [] } });
      if (r) await (await photos()).deleteMany({ _id: { $regex: `^${r._id}-` } });
      return send(chat, r ? "✅ Photos removed." : "Villa not found.");
    }
    case "/delete": {
      const r = await V.findOneAndDelete({ _id: rest[0] });
      if (r) await (await photos()).deleteMany({ _id: { $regex: `^${r._id}-` } });
      return send(chat, r ? `🗑 Deleted ${esc(r.name)}. Existing bookings are kept.` : "Villa not found.");
    }
    case "/cancel": return setStatus(chat, rest[0], "cancelled");
    default: return send(chat, HELP);
  }
}

async function setStatus(chat: string, id: string, status: BookingStatus) {
  const r = await (await bookings()).findOneAndUpdate({ _id: id }, { $set: { status } }, { returnDocument: "after" });
  return send(chat, r ? bookingText(r) : "Booking not found.");
}

async function onCallback(q: any) {
  const chat = String(q.message?.chat?.id);
  if (!(await adminIds()).includes(chat)) return tg("answerCallbackQuery", { callback_query_id: q.id, text: "Not allowed" });
  const [action, id] = String(q.data).split(":");
  const status: BookingStatus = action === "confirm" ? "confirmed" : "declined";
  // Only a pending booking can be confirmed/declined, so a double tap can't flip a decision.
  const r = await (await bookings()).findOneAndUpdate({ _id: id, status: "pending" }, { $set: { status } }, { returnDocument: "after" });
  await tg("answerCallbackQuery", { callback_query_id: q.id, text: r ? `Booking ${status}` : "Already handled" });
  if (r) await tg("editMessageText", { chat_id: chat, message_id: q.message.message_id, text: bookingText(r), parse_mode: "HTML" });
}

async function addPhoto(chat: string, m: any, caption: string) {
  const V = await villas();
  const admin = await (await admins()).findOne({ _id: chat });
  const villaId = (caption && (await V.findOne({ _id: caption.split(/\s+/)[0] }))?._id) || admin?.activeVilla;
  const villa = villaId && (await V.findOne({ _id: villaId }));
  if (!villa) return send(chat, "Which villa? Use /photos ID first (see /villas), or create one with /addvilla.");

  const best = m.photo[m.photo.length - 1]; // largest size
  const file = await tg("getFile", { file_id: best.file_id });
  if (!file.ok) return send(chat, "Couldn't download that photo, please try again.");
  const res = await fetch(`https://api.telegram.org/file/bot${TOKEN}/${file.result.file_path}`);
  const pid = `${villa._id}-${newId(6)}`;
  await (await photos()).insertOne({ _id: pid, data: new Binary(new Uint8Array(await res.arrayBuffer())), type: "image/jpeg" });
  await V.updateOne({ _id: villa._id }, { $push: { photos: `/api/photos/${pid}` } });
  // Albums arrive as separate messages; only confirm the first so the chat isn't flooded.
  if (!m.media_group_id || caption) return send(chat, `🖼 Photo added to <b>${esc(villa.name)}</b>. Send more, or /villas to review.`);
}
