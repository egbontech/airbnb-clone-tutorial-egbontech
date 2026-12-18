export const BRAND = process.env.NEXT_PUBLIC_BRAND_NAME || "Aurelia Villas";
export const TAGLINE = process.env.NEXT_PUBLIC_TAGLINE || "Private villas, curated for unhurried stays";
export const CONTACT = {
  phone: process.env.NEXT_PUBLIC_CONTACT_PHONE || "",
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL || "",
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP || "",
};
const CURRENCY = process.env.NEXT_PUBLIC_CURRENCY || "INR";

export const money = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: CURRENCY, maximumFractionDigits: 0 }).format(n);

// shortcut: one flat GST rate for all stays; India uses 12% under ₹7,500/night, so split by price if that applies to you.
export const TAX_PERCENT = Number(process.env.NEXT_PUBLIC_TAX_PERCENT ?? 18);
export const taxOn = (subtotal: number) => Math.round((subtotal * TAX_PERCENT) / 100);
