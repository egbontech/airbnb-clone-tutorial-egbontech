import { notFound } from "next/navigation";
import { blockedRanges, getVilla } from "@/lib/db";
import { money } from "@/lib/config";
import BookingForm from "@/components/BookingForm";
import { PLACEHOLDER } from "@/components/VillaCard";
import { LuBath, LuBedDouble, LuCheck, LuInfo, LuMapPin, LuUsers } from "react-icons/lu";

export const dynamic = "force-dynamic";

type SP = Promise<Record<string, string | undefined>>;

export default async function VillaPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SP }) {
  const v = await getVilla((await params).id);
  const q = await searchParams;
  if (!v || v.hidden) notFound();
  const blocked = (await blockedRanges(v._id)).map(({ checkIn, checkOut }) => ({ checkIn, checkOut }));
  const photos = v.photos.length ? v.photos : [PLACEHOLDER];

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 md:px-10">
      <p className="flex items-center gap-1.5 text-xs uppercase tracking-[0.2em] text-stone"><LuMapPin /> {v.location}</p>
      <h1 className="mt-2 font-serif text-5xl md:text-6xl">{v.name}</h1>

      <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-2 md:h-[560px] md:grid-cols-4 md:grid-rows-2">
        {photos.slice(0, 5).map((src, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={src + i} src={src} alt={`${v.name} photo ${i + 1}`}
            className={`h-64 w-full rounded-sm object-cover md:h-full ${i === 0 ? "md:col-span-2 md:row-span-2" : ""} ${i > 0 ? "hidden md:block" : ""}`} />
        ))}
      </div>
      {photos.length > 5 && (
        <div className="mt-2 flex gap-2 overflow-x-auto">
          {photos.slice(5).map((src) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={src} src={src} alt="" className="h-28 w-44 flex-none rounded-sm object-cover" />
          ))}
        </div>
      )}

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
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-sm border border-ink/10 bg-white p-6 shadow-[0_20px_60px_-30px_rgba(0,0,0,0.25)]">
            <p><span className="font-serif text-3xl">{money(v.price)}</span> <span className="text-sm text-stone">/ night + taxes</span></p>
            <BookingForm villaId={v._id} price={v.price} maxGuests={v.guests} blocked={blocked} initial={{ checkIn: q.checkIn, checkOut: q.checkOut }} />
          </div>
        </aside>
      </div>
    </div>
  );
}
