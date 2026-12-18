import { notFound } from "next/navigation";
import { blockedRanges, getVilla } from "@/lib/db";
import type { Metadata } from "next";
import { BRAND, money } from "@/lib/config";
import BookingForm from "@/components/BookingForm";
import { PLACEHOLDER } from "@/components/VillaCard";
import Gallery from "@/components/Gallery";
import { LuBath, LuBedDouble, LuCheck, LuInfo, LuMapPin, LuUsers } from "react-icons/lu";

export const dynamic = "force-dynamic";

type SP = Promise<Record<string, string | undefined>>;

// Title and preview image for links shared on WhatsApp and social apps.
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const v = await getVilla((await params).id);
  if (!v || v.hidden) return {};
  const description = `${v.bedrooms} bedrooms · up to ${v.guests} guests · ${v.location}`;
  return { title: `${v.name} · ${BRAND}`, description, openGraph: { title: v.name, description, images: v.photos.slice(0, 1) } };
}

export default async function VillaPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SP }) {
  const v = await getVilla((await params).id);
  const q = await searchParams;
  if (!v || v.hidden) notFound();
  const blocked = (await blockedRanges(v._id)).map(({ checkIn, checkOut }) => ({ checkIn, checkOut }));
  const photos = v.photos.length ? v.photos : [PLACEHOLDER];

  return (
    <div className="mx-auto max-w-7xl px-5 pb-28 pt-10 md:px-10 lg:pb-10">
      <p className="flex items-center gap-1.5 text-xs uppercase tracking-[0.2em] text-stone"><LuMapPin /> {v.location}</p>
      <h1 className="mt-2 font-serif text-5xl md:text-6xl">{v.name}</h1>

      <Gallery name={v.name} photos={photos} videos={v.videos} />

      <div className="mt-14 grid grid-cols-[minmax(0,1fr)] gap-14 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div>
          <div className="flex flex-wrap gap-8 border-y border-ink/10 py-6 text-sm">
            <span className="flex items-center gap-2"><LuUsers className="text-gold" /> Up to {v.guests} guests</span>
            <span className="flex items-center gap-2"><LuBedDouble className="text-gold" /> {v.bedrooms} bedrooms</span>
            <span className="flex items-center gap-2"><LuBath className="text-gold" /> {v.bathrooms} bathrooms</span>
          </div>
          <h2 className="mt-10 font-serif text-3xl">About the villa</h2>
          <p className="mt-4 whitespace-pre-line leading-relaxed text-stone">{v.description}</p>
          {v.amenities.length > 0 && (
            <>
              <h2 className="mt-12 font-serif text-3xl">Amenities</h2>
              <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                {v.amenities.map((a) => <li key={a} className="flex items-center gap-3 text-stone"><LuCheck className="text-gold" /> {a}</li>)}
              </ul>
            </>
          )}
          {v.rules && v.rules.length > 0 && (
            <>
              <h2 className="mt-12 font-serif text-3xl">House rules</h2>
              <ul className="mt-5 space-y-3">
                {v.rules.map((r) => <li key={r} className="flex items-start gap-3 text-stone"><LuInfo className="mt-1 flex-none text-gold" /> {r}</li>)}
              </ul>
            </>
          )}
          <h2 className="mt-12 font-serif text-3xl">Location</h2>
          <p className="mt-4 text-stone">{v.location}. The exact address is shared once your booking is confirmed.</p>
        </div>
        <aside id="book" className="scroll-mt-20 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-sm border border-ink/10 bg-white p-6 shadow-[0_20px_60px_-30px_rgba(0,0,0,0.25)]">
            <p><span className="font-serif text-3xl">{money(v.price)}</span> <span className="text-sm text-stone">/ night + taxes</span></p>
            <BookingForm villaId={v._id} price={v.price} maxGuests={v.guests} blocked={blocked} initial={{ checkIn: q.checkIn, checkOut: q.checkOut }} />
          </div>
        </aside>
      </div>

      {/* Mobile: the booking form sits below the details, so keep the price and a shortcut in reach */}
      <div className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between border-t border-ink/10 bg-ivory/95 px-5 py-3 backdrop-blur lg:hidden">
        <p><span className="font-serif text-2xl">{money(v.price)}</span> <span className="text-xs text-stone">/ night + taxes</span></p>
        <a href="#book" className="rounded-full bg-ink px-6 py-3 text-sm text-ivory">Check dates</a>
      </div>
    </div>
  );
}
