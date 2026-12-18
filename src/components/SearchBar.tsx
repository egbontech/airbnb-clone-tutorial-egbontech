// Plain GET form: works without JavaScript and lands on /villas with the filters in the URL.
type Props = { locations: string[]; values?: { location?: string; checkIn?: string; checkOut?: string; guests?: string }; compact?: boolean };

const label = "block text-[11px] font-medium uppercase tracking-[0.15em] text-stone";
const input = "mt-1 w-full bg-transparent text-sm text-ink outline-none";

export default function SearchBar({ locations, values = {}, compact }: Props) {
  const today = new Date().toISOString().slice(0, 10);
  return (
    <form action="/villas" className={`grid gap-px overflow-hidden rounded-2xl bg-ink/10 shadow-[0_25px_60px_-25px_rgba(0,0,0,0.45)] sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_0.8fr_auto] ${compact ? "" : "lg:rounded-full"}`}>
      <label className={`bg-white px-6 py-3.5 ${label}`}>Destination
        <select name="location" defaultValue={values.location ?? ""} className={input}>
          <option value="">Anywhere</option>
          {locations.map((l) => <option key={l} value={l}>{l}</option>)}
        </select>
      </label>
      <label className={`bg-white px-6 py-3.5 ${label}`}>Check-in
        <input type="date" name="checkIn" min={today} defaultValue={values.checkIn} className={input} />
      </label>
      <label className={`bg-white px-6 py-3.5 ${label}`}>Check-out
        <input type="date" name="checkOut" min={today} defaultValue={values.checkOut} className={input} />
      </label>
      <label className={`bg-white px-6 py-3.5 ${label}`}>Guests
        <select name="guests" defaultValue={values.guests ?? ""} className={input}>
          <option value="">Any</option>
          {Array.from({ length: 20 }, (_, i) => <option key={i} value={i + 1}>{i + 1}+</option>)}
        </select>
      </label>
      <div className="bg-white p-2 sm:col-span-2 lg:col-span-1">
        <button className="h-full w-full rounded-full bg-forest px-8 py-3 text-sm font-medium tracking-wide text-ivory transition hover:bg-ink">Search</button>
      </div>
    </form>
  );
}
