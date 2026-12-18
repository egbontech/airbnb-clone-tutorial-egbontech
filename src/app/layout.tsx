import type { Metadata } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import Link from "next/link";
import { Toaster } from "react-hot-toast";
import { LuMessageCircle } from "react-icons/lu";
import { BRAND, CONTACT, TAGLINE } from "@/lib/config";
import "./globals.css";

const cormorant = Cormorant_Garamond({ variable: "--font-cormorant", subsets: ["latin"], weight: ["400", "500", "600"], style: ["normal", "italic"] });
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = { title: `${BRAND} — Luxury private villas`, description: TAGLINE };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${cormorant.variable} ${inter.variable} font-sans antialiased`}>
        <header className="fixed inset-x-0 top-0 z-50 border-b border-black/5 bg-ivory/85 backdrop-blur">
          <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 md:px-10">
            <Link href="/" className="font-serif text-2xl tracking-wide">{BRAND}</Link>
            <div className="flex items-center gap-6 text-sm text-stone">
              <Link href="/villas" className="hidden hover:text-ink sm:block">Villas</Link>
              <Link href="/#how" className="hidden hover:text-ink sm:block">How it works</Link>
              <Link href="/#contact" className="hidden hover:text-ink sm:block">Contact</Link>
              <Link href="/villas" className="rounded-full bg-ink px-5 py-2 text-ivory transition hover:bg-forest">Book a stay</Link>
            </div>
          </nav>
        </header>
        <main className="pt-16">{children}</main>
        <footer id="contact" className="mt-24 bg-forest text-ivory/80">
          <div className="mx-auto grid max-w-7xl gap-10 px-5 py-16 md:grid-cols-3 md:px-10">
            <div>
              <p className="font-serif text-3xl text-ivory">{BRAND}</p>
              <p className="mt-3 max-w-xs text-sm leading-relaxed">{TAGLINE}</p>
            </div>
            <div className="text-sm leading-7">
              <p className="mb-2 text-xs uppercase tracking-[0.2em] text-gold">Reservations</p>
              {CONTACT.phone && <p><a href={`tel:${CONTACT.phone}`} className="hover:text-ivory">{CONTACT.phone}</a></p>}
              {CONTACT.email && <p><a href={`mailto:${CONTACT.email}`} className="hover:text-ivory">{CONTACT.email}</a></p>}
              {CONTACT.whatsapp && <p><a href={`https://wa.me/${CONTACT.whatsapp.replace(/\D/g, "")}`} className="hover:text-ivory">WhatsApp us</a></p>}
              {!CONTACT.phone && !CONTACT.email && !CONTACT.whatsapp && <p>Request a booking on any villa page and our team will be in touch within hours.</p>}
            </div>
            <div className="text-sm leading-7">
              <p className="mb-2 text-xs uppercase tracking-[0.2em] text-gold">Explore</p>
              <p><Link href="/villas" className="hover:text-ivory">All villas</Link></p>
              <p><Link href="/#how" className="hover:text-ivory">How it works</Link></p>
            </div>
          </div>
          <p className="border-t border-white/10 py-6 text-center text-xs text-ivory/50">© {new Date().getFullYear()} {BRAND}. All rights reserved.</p>
        </footer>
        {CONTACT.whatsapp && (
          <a href={`https://wa.me/${CONTACT.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noopener" aria-label="Chat with us on WhatsApp"
            className="fixed bottom-24 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-2xl text-white shadow-lg transition hover:scale-105 lg:bottom-6">
            <LuMessageCircle />
          </a>
        )}
        <Toaster position="top-center" />
      </body>
    </html>
  );
}
