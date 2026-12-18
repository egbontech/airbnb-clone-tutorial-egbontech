import { Binary, MongoClient, type Db } from "mongodb";
import { randomBytes } from "node:crypto";
import { overlaps } from "./booking";

export type Villa = {
  _id: string;
  name: string;
  location: string;
  price: number; // per night
  guests: number;
  bedrooms: number;
  bathrooms: number;
  description: string;
  amenities: string[];
  rules?: string[];
  photos: string[]; // URLs
  videos?: string[]; // mp4 URLs, each with a same-named .jpg poster
  hidden?: boolean;
  createdAt: Date;
};

export type BookingStatus = "pending" | "confirmed" | "declined" | "cancelled";
export type Booking = {
  _id: string;
  villaId: string;
  villaName: string;
  name: string;
  email: string;
  phone: string;
  guests: number;
  checkIn: string; // yyyy-mm-dd
  checkOut: string;
  nights: number;
  subtotal?: number;
  tax?: number;
  total: number; // incl. tax
  notes: string;
  status: BookingStatus;
  createdAt: Date;
};

export type Admin = { _id: string; activeVilla?: string };
export type Photo = { _id: string; data: Binary; type: string };
export { Binary };

export const newId = (bytes = 3) => randomBytes(bytes).toString("hex");
// With a separate MONGODB_USER, wait for the password too, so a half-configured DB shows samples instead of erroring.
export const dbConfigured = () => Boolean(process.env.MONGODB_URI && (!process.env.MONGODB_USER || process.env.MONGODB_PASSWORD));

const g = globalThis as unknown as { _mongo?: Promise<Db> };
function db(): Promise<Db> {
  if (!g._mongo) {
    const user = process.env.MONGODB_USER, password = process.env.MONGODB_PASSWORD;
    const client = new MongoClient(process.env.MONGODB_URI!, user && password ? { auth: { username: user, password } } : {});
    g._mongo = client.connect().then(async (c) => {
      const d = c.db(process.env.MONGODB_DB || "villas");
      await seedOnce(d);
      return d;
    });
    g._mongo.catch(() => (g._mongo = undefined)); // retry on next call after a failed connect
  }
  return g._mongo;
}

// Insert each brochure villa the first time this database sees it. A marker per villa means villas added later still get
// seeded, while villas deleted from Telegram stay deleted.
async function seedOnce(d: Db) {
  for (const v of SAMPLE_VILLAS) {
    try {
      await d.collection<{ _id: string }>("meta").insertOne({ _id: `seeded:${v._id}` });
    } catch {
      continue; // already seeded (duplicate key)
    }
    await d.collection<Villa>("villas").insertOne(v).catch(() => {});
  }
}

export const villas = async () => (await db()).collection<Villa>("villas");
export const bookings = async () => (await db()).collection<Booking>("bookings");
export const admins = async () => (await db()).collection<Admin>("admins");
export const photos = async () => (await db()).collection<Photo>("photos");

const ACTIVE: BookingStatus[] = ["pending", "confirmed"];

export async function listVillas(includeHidden = false): Promise<Villa[]> {
  if (!dbConfigured()) return SAMPLE_VILLAS;
  return (await villas()).find(includeHidden ? {} : { hidden: { $ne: true } }).sort({ createdAt: 1 }).toArray();
}

export async function getVilla(id: string): Promise<Villa | null> {
  if (!dbConfigured()) return SAMPLE_VILLAS.find((v) => v._id === id) ?? null;
  return (await villas()).findOne({ _id: id });
}

export async function blockedRanges(villaId: string) {
  if (!dbConfigured()) return [];
  const today = new Date().toISOString().slice(0, 10);
  return (await bookings())
    .find({ villaId, status: { $in: ACTIVE }, checkOut: { $gt: today } }, { projection: { checkIn: 1, checkOut: 1 } })
    .toArray();
}

// Villa ids with an active booking overlapping [checkIn, checkOut).
export async function bookedVillaIds(checkIn: string, checkOut: string): Promise<Set<string>> {
  if (!dbConfigured()) return new Set();
  const ids = await (await bookings()).distinct("villaId", { status: { $in: ACTIVE }, checkIn: { $lt: checkOut }, checkOut: { $gt: checkIn } });
  return new Set(ids);
}

// Inserts the booking, then re-checks: if an earlier active booking overlaps, ours loses and is removed.
// This keeps two simultaneous requests for the same dates from both succeeding, without transactions.
export async function createBooking(b: Booking): Promise<boolean> {
  const col = await bookings();
  await col.insertOne(b);
  const clash = await col.find({ villaId: b.villaId, status: { $in: ACTIVE }, _id: { $ne: b._id }, checkIn: { $lt: b.checkOut }, checkOut: { $gt: b.checkIn } }).toArray();
  const lost = clash.some((c) => overlaps(c, b) && (c.createdAt < b.createdAt || (+c.createdAt === +b.createdAt && c._id < b._id)));
  if (lost) await col.deleteOne({ _id: b._id });
  return !lost;
}

const RULES = [
  "Check-in 1 PM · Check-out 10:30 AM",
  "Valid photo ID and a security deposit are required",
  "Events allowed on request",
  "No pets in the pool or on beds",
  "Damages are chargeable",
];
const pics = (slug: string, n: number) => Array.from({ length: n }, (_, i) => `/images/villas/${slug}-${i + 1}.jpg`);

// Real villas from the owner's brochures. Shown until MongoDB is configured, then seeded into it once.
// shortcut: prices, guest counts and the Graham and Jasmine Arbour locations are placeholders (brochures list none); set real values with /edit.
const SAMPLE_VILLAS: Villa[] = [
  {
    _id: "house-of-tree", name: "House of Tree", location: "Udaipur, Rajasthan", price: 30000, guests: 8, bedrooms: 4, bathrooms: 4,
    description:
      "A modern 4-bedroom villa surrounded by trees with the Aravalli hills on the horizon. A double-height living room, spacious en-suite bedrooms with balconies, an open-air nature bath with jacuzzi and unique Kashmiri artefacts throughout. Outside: a private pool, a lawn garden for picnics and a bonfire area. 5 km from the city, 3 km from Bade Lake, 7–8 km from Fateh Sagar Lake and 8 km from Lake Pichola.",
    amenities: ["Private pool", "Jacuzzi", "Private chef", "Outdoor dining setup", "Bonfire area", "Garden", "Housekeeping", "Daily essentials", "Power backup", "Air conditioning"],
    rules: RULES, photos: pics("house-of-tree", 12), createdAt: new Date(0),
  },
  {
    _id: "graham", name: "Graham", location: "Udaipur, Rajasthan", price: 22000, guests: 6, bedrooms: 3, bathrooms: 3,
    description:
      "A single-storey white villa with tiled roofs, black-framed glass and a pool that runs the length of the house, set in a wide private lawn. Three airy bedrooms with original art, an open living and dining hall with a kitchen island, and 24/7 service. Add-ons on request: floating breakfast, bartender, live musician, Langa folk party, sound healing and DJ night.",
    amenities: ["Private pool", "Private chef", "24/7 service", "Living room", "Dining room", "Car parking", "Lawn", "Air conditioning"],
    rules: RULES, photos: pics("graham", 11), createdAt: new Date(1),
  },
  {
    _id: "jasmine-arbour", name: "Jasmine Arbour", location: "Udaipur, Rajasthan", price: 45000, guests: 12, bedrooms: 6, bathrooms: 6,
    description:
      "A modern two-storey villa with six en-suite bedrooms, a rooftop terrace and hill views on every side. The tiled pool deck has a pool slide, a waterfall and a floating day-bed, with a covered lounge and a wide lawn for outdoor dining. Inside: a bright living room, a dining room for ten and a fully fitted kitchen.",
    amenities: ["Private pool", "Pool slide", "Rooftop terrace", "Lawn", "Living room", "Dining room", "Fully equipped kitchen", "Car parking", "Air conditioning"],
    rules: RULES, photos: pics("jasmine-arbour", 14), createdAt: new Date(2),
  },
  {
    // shortcut: name, price, sizes and description are placeholders until the owner sends the real details.
    _id: "new-villa", name: "New Villa", location: "Udaipur, Rajasthan", price: 30000, guests: 10, bedrooms: 4, bathrooms: 4,
    description:
      "A contemporary villa at the foot of the Aravalli hills, with sculpted wavy garden walls and lantern-lit stone paths. The curved private pool sits beside a lawn lined with palms and a shaded verandah for evening drinks. Inside, a double living room and a dining table for eight open onto the pool through floor-to-ceiling glass, under woven bamboo pendants.",
    amenities: ["Private pool", "Lawn", "Verandah seating", "Living room", "Dining for 8", "Car parking", "Air conditioning"],
    rules: RULES, photos: pics("new-villa", 4), videos: ["/videos/new-villa-1.mp4"], createdAt: new Date(3),
  },
  {
    // shortcut: name, price, sizes and description are placeholders until the owner sends the real details.
    _id: "villa-five", name: "Villa Five", location: "Udaipur, Rajasthan", price: 35000, guests: 10, bedrooms: 5, bathrooms: 5,
    description:
      "A hillside villa with a curved, lantern-lit pool, a waterfall wall and sculpted white garden walls. A shaded verandah with cane seating opens into a living room under woven bamboo pendants and a dining table for eight. Bedrooms are calm and spacious, with low platform beds, botanical art and large windows, and the en-suite bathrooms include sunken soaking tubs.",
    amenities: ["Private pool", "Waterfall feature", "Sunken bathtubs", "Verandah seating", "Living room", "Dining for 8", "Lawn", "Air conditioning"],
    rules: RULES, photos: pics("villa-five", 13), videos: ["/videos/villa-five-1.mp4", "/videos/villa-five-2.mp4"], createdAt: new Date(4),
  },
];
