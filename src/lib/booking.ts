// Pure booking rules, shared by the API and tests.
export type Range = { checkIn: string; checkOut: string };

const DAY = 86_400_000;
const parse = (d: string) => (/^\d{4}-\d{2}-\d{2}$/.test(d) ? Date.parse(d + "T00:00:00Z") : NaN);

export function nightsBetween(checkIn: string, checkOut: string) {
  return Math.round((parse(checkOut) - parse(checkIn)) / DAY);
}

// Ranges are [checkIn, checkOut): a guest can check in the day another checks out.
export const overlaps = (a: Range, b: Range) => a.checkIn < b.checkOut && b.checkIn < a.checkOut;

export function validateStay(r: Range, today: string, maxGuests: number, guests: number): string | null {
  if (Number.isNaN(parse(r.checkIn)) || Number.isNaN(parse(r.checkOut))) return "Invalid dates";
  if (r.checkIn < today) return "Check-in cannot be in the past";
  const n = nightsBetween(r.checkIn, r.checkOut);
  if (n < 1) return "Check-out must be after check-in";
  if (n > 60) return "Stays are limited to 60 nights";
  if (!Number.isInteger(guests) || guests < 1 || guests > maxGuests) return `This villa hosts up to ${maxGuests} guests`;
  return null;
}
