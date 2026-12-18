import { createBooking, dbConfigured, getVilla, newId, type Booking } from "@/lib/db";
import { nightsBetween, validateStay } from "@/lib/booking";
import { notifyNewBooking } from "@/lib/telegram";
import { taxOn } from "@/lib/config";

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function POST(req: Request) {
  if (!dbConfigured()) return Response.json({ error: "Online booking opens soon. Please contact us directly." }, { status: 503 });
  const body = await req.json().catch(() => ({}));
  const villa = await getVilla(str(body.villaId, 40));
  if (!villa || villa.hidden) return Response.json({ error: "Villa not found" }, { status: 404 });

  const b = {
    checkIn: str(body.checkIn, 10), checkOut: str(body.checkOut, 10), guests: Number(body.guests),
    name: str(body.name, 100), email: str(body.email, 200), phone: str(body.phone, 30), notes: str(body.notes, 1000),
  };
  if (!b.name || !/^\S+@\S+\.\S+$/.test(b.email) || b.phone.replace(/\D/g, "").length < 7)
    return Response.json({ error: "Please enter your name, a valid email and phone number" }, { status: 400 });
  const err = validateStay(b, new Date().toISOString().slice(0, 10), villa.guests, b.guests);
  if (err) return Response.json({ error: err }, { status: 400 });

  const nights = nightsBetween(b.checkIn, b.checkOut);
  const subtotal = nights * villa.price, tax = taxOn(subtotal);
  const booking: Booking = { _id: newId(8), villaId: villa._id, villaName: villa.name, ...b, nights, subtotal, tax, total: subtotal + tax, status: "pending", createdAt: new Date() };
  if (!(await createBooking(booking))) return Response.json({ error: "Those dates were just booked. Please choose other dates." }, { status: 409 });
  await notifyNewBooking(booking).catch(console.error);
  return Response.json({ id: booking._id });
}
