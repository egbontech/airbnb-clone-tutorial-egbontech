import Link from "next/link";
import { bookedVillaIds, listVillas } from "@/lib/db";
import { nightsBetween } from "@/lib/booking";
import VillaCard from "@/components/VillaCard";
import SearchBar from "@/components/SearchBar";

export const dynamic = "force-dynamic";

type SP = Promise<Record<string, string | undefined>>;
const SORTS = { recommended: "Recommended", "price-asc": "Price: low to high", "price-desc": "Price: high to low", "guests-desc": "Largest first" } as const;

export default async function VillasPage({ searchParams }: { searchParams: SP }) {
  const q = await searchParams;
  const all = await listVillas();
  const guests = Number(q.guests) || 0;
  const hasDates = Boolean(q.checkIn && q.checkOut && nightsBetween(q.checkIn, q.checkOut) > 0);
  const booked = hasDates ? await bookedVillaIds(q.checkIn!, q.checkOut!) : new Set<string>();
  const sort = (q.sort ?? "recommended") as keyof typeof SORTS;

  const villas = all
    .filter((v) => (!q.location || v.location === q.location) && v.guests >= guests && !booked.has(v._id))
    .sort((a, b) => sort === "price-asc" ? a.price - b.price : sort === "price-desc" ? b.price - a.price : sort === "guests-desc" ? b.guests - a.guests : 0);

  // Carry the chosen dates into the villa page so the calendar is pre-filled.
  const carry = hasDates ? `?checkIn=${q.checkIn}&checkOut=${q.checkOut}` : "";
  const keep = (extra: Record<string, string>) => "/villas?" + new URLSearchParams({ ...(q as Record<string, string>), ...extra }).toString();

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 md:px-10">
      <SearchBar compact locations={[...new Set(all.map((v) => v.location))]} values={q} />
      <div className="mt-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl">{q.location ? `Villas in ${q.location}` : "All villas"}</h1>
          <p className="mt-1 text-sm text-stone">
            {villas.length} villa{villas.length === 1 ? "" : "s"}{hasDates ? ` available ${q.checkIn} → ${q.checkOut}` : ""}{guests ? ` for ${guests}+ guests` : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-sm">
          {Object.entries(SORTS).map(([k, l]) => (
            <Link key={k} href={keep({ sort: k })} className={`rounded-full border px-4 py-1.5 ${sort === k ? "border-ink bg-ink text-ivory" : "border-ink/20 hover:border-ink"}`}>{l}</Link>
          ))}
        </div>
      </div>
      {villas.length ? (
        <div className="mt-10 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {villas.map((v) => <VillaCard key={v._id} v={v} query={carry} />)}
        </div>
      ) : (
        <div className="mt-16 text-center">
          <p className="font-serif text-3xl">No villas match your search</p>
          <p className="mt-2 text-stone">Try different dates or another destination.</p>
          <Link href="/villas" className="mt-6 inline-block rounded-full border border-ink px-6 py-2.5 text-sm hover:bg-ink hover:text-ivory">Clear filters</Link>
        </div>
      )}
    </div>
  );
}
