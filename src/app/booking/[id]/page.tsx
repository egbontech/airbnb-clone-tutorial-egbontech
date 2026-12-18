import Link from "next/link";
import { notFound } from "next/navigation";
import { bookings, dbConfigured } from "@/lib/db";
import { money } from "@/lib/config";

export const dynamic = "force-dynamic";

const COPY = {
  pending: ["Request received", "Thank you. Our reservations team is reviewing your request and will contact you shortly to confirm."],
  confirmed: ["Your stay is confirmed", "We look forward to welcoming you. Our team will be in touch with arrival details."],
  declined: ["Dates unavailable", "We're sorry, we couldn't confirm these dates. Please choose other dates or another villa."],
  cancelled: ["Booking cancelled", "This booking has been cancelled."],
};

export default async function BookingPage({ params }: { params: Promise<{ id: string }> }) {
  if (!dbConfigured()) notFound();
  const b = await (await bookings()).findOne({ _id: (await params).id });
  if (!b) notFound();
  const [title, text] = COPY[b.status];
  return (
    <div className="mx-auto max-w-xl px-5 py-24 text-center">
      <p className="text-xs uppercase tracking-[0.3em] text-gold">Reference {b._id}</p>
      <h1 className="mt-4 font-serif text-5xl">{title}</h1>
      <p className="mt-4 text-stone">{text}</p>
      <dl className="mt-10 divide-y divide-ink/10 border-y border-ink/10 text-left text-sm">
        {[["Villa", b.villaName], ["Dates", `${b.checkIn} → ${b.checkOut}`], ["Nights", b.nights], ["Guests", b.guests], ...(b.tax ? [["Stay", money(b.subtotal ?? b.total - b.tax)], ["Taxes", money(b.tax)]] : []), ["Total", money(b.total)]].map(([k, v]) => (
          <div key={k} className="flex justify-between py-3"><dt className="text-stone">{k}</dt><dd>{v}</dd></div>
        ))}
      </dl>
      <p className="mt-6 text-xs text-stone">Bookmark this page to check your booking status.</p>
      <Link href="/" className="mt-10 inline-block rounded-full border border-ink px-8 py-3 text-sm hover:bg-ink hover:text-ivory">Back to the collection</Link>
    </div>
  );
}
