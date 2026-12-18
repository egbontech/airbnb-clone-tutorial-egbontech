"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { DateRange, type Range } from "react-date-range";
import { addDays, eachDayOfInterval, format, subDays } from "date-fns";
import toast from "react-hot-toast";
import { money, taxOn, TAX_PERCENT } from "@/lib/config";
import { nightsBetween, overlaps } from "@/lib/booking";
import "react-date-range/dist/styles.css";
import "react-date-range/dist/theme/default.css";

type Props = { villaId: string; price: number; maxGuests: number; blocked: { checkIn: string; checkOut: string }[]; initial?: { checkIn?: string; checkOut?: string } };
const ymd = (d: Date) => format(d, "yyyy-MM-dd");
const field = "w-full rounded-sm border border-ink/15 bg-ivory/40 px-3 py-2.5 text-sm outline-none focus:border-gold";

export default function BookingForm({ villaId, price, maxGuests, blocked, initial }: Props) {
  const router = useRouter();
  const [range, setRange] = useState<Range>(() => {
    const ok = initial?.checkIn && initial.checkOut && nightsBetween(initial.checkIn, initial.checkOut) > 0;
    return ok ? { startDate: new Date(initial.checkIn + "T00:00"), endDate: new Date(initial.checkOut + "T00:00"), key: "selection" } : { startDate: undefined, endDate: undefined, key: "selection" };
  });
  const [loading, setLoading] = useState(false);
  // Nights already taken: checkIn .. checkOut-1 (the checkout day stays free for a new arrival).
  const disabledDates = blocked.flatMap((b) => eachDayOfInterval({ start: new Date(b.checkIn + "T00:00"), end: subDays(new Date(b.checkOut + "T00:00"), 1) }));

  const checkIn = range.startDate && ymd(range.startDate);
  const checkOut = range.endDate && ymd(range.endDate);
  const nights = checkIn && checkOut ? nightsBetween(checkIn, checkOut) : 0;

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!nights) return toast.error("Select your check-in and check-out dates");
    if (blocked.some((b) => overlaps(b, { checkIn: checkIn!, checkOut: checkOut! }))) return toast.error("Some of those nights are already booked");
    setLoading(true);
    const res = await fetch("/api/bookings", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ villaId, checkIn, checkOut, ...Object.fromEntries(new FormData(e.currentTarget)) }),
    });
    const json = await res.json().catch(() => ({ error: "Something went wrong" }));
    setLoading(false);
    if (!res.ok) return toast.error(json.error);
    router.push(`/booking/${json.id}`);
  }

  return (
    <form onSubmit={submit} className="mt-5 space-y-4">
      <DateRange
        ranges={[{ ...range, startDate: range.startDate ?? new Date(), endDate: range.endDate ?? new Date() }]}
        onChange={(r) => setRange(r.selection)}
        minDate={new Date()} maxDate={addDays(new Date(), 540)} disabledDates={disabledDates}
        rangeColors={["#1f3a32"]} showDateDisplay={false} direction="vertical"
      />
      <div className="grid grid-cols-2 gap-3 text-sm">
        <div className="rounded-sm border border-ink/10 p-3"><p className="text-xs uppercase tracking-wider text-stone">Check-in</p>{checkIn && nights ? format(range.startDate!, "d MMM yyyy") : "—"}</div>
        <div className="rounded-sm border border-ink/10 p-3"><p className="text-xs uppercase tracking-wider text-stone">Check-out</p>{nights ? format(range.endDate!, "d MMM yyyy") : "—"}</div>
      </div>
      <label className="block text-xs uppercase tracking-wider text-stone">Guests
        <select name="guests" className={`${field} mt-1 normal-case tracking-normal text-ink`} defaultValue={Math.min(2, maxGuests)}>
          {Array.from({ length: maxGuests }, (_, i) => <option key={i} value={i + 1}>{i + 1} guest{i ? "s" : ""}</option>)}
        </select>
      </label>
      <input name="name" required placeholder="Full name" className={field} autoComplete="name" />
      <input name="email" required type="email" placeholder="Email" className={field} autoComplete="email" />
      <input name="phone" required type="tel" placeholder="Phone / WhatsApp" className={field} autoComplete="tel" />
      <textarea name="notes" rows={2} placeholder="Special requests (optional)" className={field} />
      {nights > 0 && (
        <div className="space-y-2 border-t border-ink/10 pt-4 text-sm">
          <div className="flex justify-between"><span className="text-stone">{money(price)} × {nights} night{nights > 1 ? "s" : ""}</span><span>{money(price * nights)}</span></div>
          {TAX_PERCENT > 0 && <div className="flex justify-between"><span className="text-stone">Taxes (GST {TAX_PERCENT}%)</span><span>{money(taxOn(price * nights))}</span></div>}
          <div className="flex justify-between border-t border-ink/10 pt-2 font-semibold"><span>Total</span><span>{money(price * nights + taxOn(price * nights))}</span></div>
        </div>
      )}
      <button disabled={loading} className="w-full rounded-full bg-ink py-3.5 text-sm tracking-wide text-ivory transition hover:bg-forest disabled:opacity-60">
        {loading ? "Sending request…" : "Request to book"}
      </button>
      <p className="text-center text-xs text-stone">You won&apos;t be charged now. We confirm availability and contact you personally.</p>
    </form>
  );
}
