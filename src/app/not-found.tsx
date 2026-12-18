import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-5 py-32 text-center">
      <h1 className="font-serif text-5xl">Page not found</h1>
      <Link href="/" className="mt-8 inline-block rounded-full border border-ink px-8 py-3 text-sm hover:bg-ink hover:text-ivory">Back to the collection</Link>
    </div>
  );
}
