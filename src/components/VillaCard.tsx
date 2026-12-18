import Link from "next/link";
import type { Villa } from "@/lib/db";
import { money } from "@/lib/config";

export const PLACEHOLDER = "/images/villas/house-of-tree-1.jpg";

export default function VillaCard({ v, query = "" }: { v: Villa; query?: string }) {
  return (
    <Link href={`/villas/${v._id}${query}`} className="group block">
      <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-sand">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={v.photos[0] || PLACEHOLDER} alt={v.name} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {v.amenities.slice(0, 2).map((a) => (
            <span key={a} className="rounded-full bg-white/90 px-3 py-1 text-[11px] font-medium text-ink backdrop-blur">{a}</span>
          ))}
        </div>
      </div>
      <div className="mt-4 flex items-start justify-between gap-4">
        <div>
          <h3 className="font-serif text-2xl leading-tight">{v.name}</h3>
          <p className="mt-0.5 text-sm text-stone">{v.location}</p>
        </div>
      </div>
      <p className="mt-2 text-xs text-stone">Up to {v.guests} guests · {v.bedrooms} bedrooms · {v.bathrooms} baths</p>
      <p className="mt-3 text-sm"><span className="text-lg font-semibold">{money(v.price)}</span> <span className="text-stone">/ night + taxes</span></p>
    </Link>
  );
}
