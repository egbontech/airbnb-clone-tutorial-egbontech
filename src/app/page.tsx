import Link from "next/link";
import { listVillas, type Villa } from "@/lib/db";
import { BRAND, TAGLINE } from "@/lib/config";
import VillaCard from "@/components/VillaCard";
import SearchBar from "@/components/SearchBar";

export const dynamic = "force-dynamic";

const STEPS = [
  ["Find your villa", "Search by destination, dates and group size. Only villas free on your dates are shown."],
  ["Request to book", "Send your details in a minute. Nothing is charged online."],
  ["We confirm personally", "Our team confirms availability, shares payment details and plans your arrival."],
];

const PROMISES = [
  ["Private & exclusive", "Every villa is yours alone — no shared pools, no shared walls."],
  ["Personally inspected", "Each home is chosen and checked by our own team before it is listed."],
  ["A real person, always", "Your request goes straight to our reservations team, not a call centre."],
];

// Destinations derived from the villas themselves, so they update as villas are added from Telegram.
function destinations(villas: Villa[]) {
  const map = new Map<string, { count: number; photo?: string }>();
  for (const v of villas) {
    const d = map.get(v.location) ?? { count: 0, photo: v.photos[0] };
    d.count++;
    map.set(v.location, d);
  }
  return [...map].map(([name, d]) => ({ name, ...d }));
}

export default async function Home() {
  const villas = await listVillas();
  const places = destinations(villas);
  return (
    <>
      <section className="relative">
        <div className="relative flex min-h-[78vh] items-center overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={villas[0]?.photos[0] || "/images/villas/graham-1.jpg"} alt="" className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-black/30 to-black/60" />
          <div className="relative mx-auto w-full max-w-6xl px-5 pb-24 pt-10 text-center text-ivory md:px-10">
            <p className="text-xs uppercase tracking-[0.35em] text-ivory/80">{BRAND}</p>
            <h1 className="mx-auto mt-4 max-w-3xl font-serif text-5xl leading-[1.05] md:text-7xl">{TAGLINE}</h1>
            <p className="mx-auto mt-5 max-w-xl text-ivory/85">Handpicked private villas with pools, gardens and space for everyone.</p>
            <div className="mx-auto mt-10 max-w-5xl text-left">
              <SearchBar locations={places.map((p) => p.name)} />
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-ink/10 bg-white">
        <div className="mx-auto grid max-w-6xl grid-cols-3 divide-x divide-ink/10 px-5 py-8 text-center md:px-10">
          {[[villas.length, "Private villas"], [places.length, "Destinations"], ["24/7", "Guest support"]].map(([n, l]) => (
            <div key={l as string}><p className="font-serif text-3xl md:text-4xl">{n}</p><p className="mt-1 text-xs uppercase tracking-[0.15em] text-stone">{l}</p></div>
          ))}
        </div>
      </section>

      {places.length > 0 && (
        <section className="mx-auto max-w-7xl px-5 pt-24 md:px-10">
          <p className="text-xs uppercase tracking-[0.3em] text-gold">Destinations</p>
          <h2 className="mt-3 font-serif text-4xl md:text-5xl">Where would you like to go?</h2>
          <div className="mt-10 flex snap-x gap-5 overflow-x-auto pb-4">
            {places.map((p) => (
              <Link key={p.name} href={`/villas?location=${encodeURIComponent(p.name)}`} className="group relative h-80 w-64 flex-none snap-start overflow-hidden rounded-xl bg-sand">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.photo || "/images/villas/house-of-tree-1.jpg"} alt="" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
                <div className="absolute bottom-0 p-5 text-ivory">
                  <p className="font-serif text-2xl">{p.name}</p>
                  <p className="text-sm text-ivory/80">{p.count} villa{p.count > 1 ? "s" : ""}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section id="villas" className="mx-auto max-w-7xl scroll-mt-20 px-5 py-24 md:px-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-gold">The Collection</p>
            <h2 className="mt-3 font-serif text-4xl md:text-5xl">Homes worth travelling for</h2>
          </div>
          <Link href="/villas" className="rounded-full border border-ink px-6 py-2.5 text-sm hover:bg-ink hover:text-ivory">View all villas</Link>
        </div>
        {villas.length ? (
          <div className="mt-12 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
            {villas.slice(0, 6).map((v) => <VillaCard key={v._id} v={v} />)}
          </div>
        ) : (
          <p className="mt-10 text-stone">New villas are being added. Please check back soon.</p>
        )}
      </section>

      <section id="how" className="bg-forest text-ivory">
        <div className="mx-auto max-w-7xl px-5 py-24 md:px-10">
          <p className="text-xs uppercase tracking-[0.3em] text-gold">How it works</p>
          <h2 className="mt-3 font-serif text-4xl md:text-5xl">Booking a villa, simplified</h2>
          <div className="mt-14 grid gap-10 md:grid-cols-3">
            {STEPS.map(([t, d], i) => (
              <div key={t}>
                <p className="flex h-12 w-12 items-center justify-center rounded-full border border-gold font-serif text-xl text-gold">{i + 1}</p>
                <h3 className="mt-5 font-serif text-2xl">{t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ivory/70">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="experience" className="scroll-mt-16 bg-sand/60">
        <div className="mx-auto max-w-7xl px-5 py-24 md:px-10">
          <p className="text-xs uppercase tracking-[0.3em] text-gold">Why {BRAND}</p>
          <h2 className="mt-3 max-w-2xl font-serif text-4xl md:text-5xl">Effortless from the first message to the last morning</h2>
          <div className="mt-14 grid gap-12 md:grid-cols-3">
            {PROMISES.map(([t, d], i) => (
              <div key={t} className="border-t border-ink/15 pt-6">
                <p className="font-serif text-xl text-gold">0{i + 1}</p>
                <h3 className="mt-2 font-serif text-2xl">{t}</h3>
                <p className="mt-3 text-sm leading-relaxed text-stone">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
