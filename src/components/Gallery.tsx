"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { LuChevronLeft, LuChevronRight, LuGrid2X2, LuPlay, LuX } from "react-icons/lu";

type Media = { src: string; video?: boolean };

// Photo grid (desktop), swipeable strip (mobile) and a full-screen viewer for photos and videos.
export default function Gallery({ name, photos, videos = [] }: { name: string; photos: string[]; videos?: string[] }) {
  const media: Media[] = [...photos.map((src) => ({ src })), ...videos.map((src) => ({ src, video: true }))];
  const [open, setOpen] = useState<number | null>(null);
  const n = media.length;
  const go = useCallback((d: number) => setOpen((i) => (i === null ? i : (i + d + n) % n)), [n]);
  const firstVideo = media.findIndex((m) => m.video);
  const mosaic = n >= 5; // fewer than five: equal columns, so the grid has no empty cells

  return (
    <>
      {/* Mobile: every photo and video, swipeable */}
      <div className="-mx-5 mt-8 flex snap-x snap-mandatory gap-2 overflow-x-auto px-5 pb-2 md:hidden">
        {media.map((m, i) => (
          <button key={m.src} onClick={() => setOpen(i)} className="relative h-72 w-[85%] flex-none snap-center overflow-hidden rounded-xl bg-sand" aria-label={`Open ${m.video ? "video" : "photo"} ${i + 1} of ${n}`}>
            <Thumb m={m} alt={`${name} ${i + 1}`} lazy={i > 1} />
            <span className="absolute bottom-3 right-3 rounded-full bg-black/60 px-2.5 py-1 text-xs text-white">{i + 1} / {n}</span>
          </button>
        ))}
      </div>

      {/* Desktop: five-photo mosaic */}
      <div className={`relative mt-8 hidden h-[560px] gap-2 overflow-hidden rounded-xl md:grid ${mosaic ? "grid-cols-4 grid-rows-2" : ""}`}
        style={mosaic ? undefined : { gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
        {media.slice(0, 5).map((m, i) => (
          <button key={m.src} onClick={() => setOpen(i)} className={`group relative overflow-hidden bg-sand ${mosaic && i === 0 ? "col-span-2 row-span-2" : ""}`} aria-label={`Open ${m.video ? "video" : "photo"} ${i + 1} of ${n}`}>
            <Thumb m={m} alt={`${name} ${i + 1}`} className="transition duration-500 group-hover:scale-105" />
          </button>
        ))}
        <div className="absolute bottom-4 right-4 flex gap-2">
          {firstVideo >= 5 && (
            <button onClick={() => setOpen(firstVideo)} className="flex items-center gap-2 rounded-full bg-white/95 px-4 py-2 text-sm shadow hover:bg-white"><LuPlay /> Watch video</button>
          )}
          {n > 1 && (
            <button onClick={() => setOpen(0)} className="flex items-center gap-2 rounded-full bg-white/95 px-4 py-2 text-sm shadow hover:bg-white"><LuGrid2X2 /> Show all {n}</button>
          )}
        </div>
      </div>

      {open !== null && <Viewer media={media} i={open} name={name} close={() => setOpen(null)} go={go} />}
    </>
  );
}

function Thumb({ m, alt, className = "", lazy }: { m: Media; alt: string; className?: string; lazy?: boolean }) {
  const cls = `h-full w-full object-cover ${className}`;
  if (!m.video) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={m.src} alt={alt} loading={lazy ? "lazy" : undefined} className={cls} />;
  }
  return (
    <>
      <video src={m.src} poster={m.src.replace(/\.mp4$/, ".jpg")} muted playsInline autoPlay loop preload="metadata" className={cls} />
      <span className="absolute left-3 top-3 flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-1 text-xs text-white"><LuPlay /> Video</span>
    </>
  );
}

function Viewer({ media, i, name, close, go }: { media: Media[]; i: number; name: string; close: () => void; go: (d: number) => void }) {
  const closeBtn = useRef<HTMLButtonElement>(null);
  const touchX = useRef<number | null>(null);
  const m = media[i];

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", key);
    closeBtn.current?.focus();
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", key);
    };
  }, [close, go]);

  const nav = "absolute top-1/2 hidden -translate-y-1/2 rounded-full bg-white/10 p-3 text-2xl text-white hover:bg-white/25 sm:block";
  return (
    <div role="dialog" aria-modal="true" aria-label={`${name} gallery`} className="fixed inset-0 z-[60] flex flex-col bg-black/95"
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
        touchX.current = null;
      }}>
      <div className="flex items-center justify-between px-5 py-4 text-sm text-white/80">
        <span>{i + 1} / {media.length}</span>
        <button ref={closeBtn} onClick={close} className="rounded-full p-2 text-2xl text-white hover:bg-white/15" aria-label="Close gallery"><LuX /></button>
      </div>
      <div className="relative flex min-h-0 flex-1 items-center justify-center px-2 pb-4 sm:px-20">
        {m.video ? (
          <video key={m.src} src={m.src} controls autoPlay playsInline className="max-h-full max-w-full" />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={m.src} src={m.src} alt={`${name} ${i + 1}`} className="max-h-full max-w-full object-contain" />
        )}
        {media.length > 1 && (
          <>
            <button onClick={() => go(-1)} className={`${nav} left-4`} aria-label="Previous"><LuChevronLeft /></button>
            <button onClick={() => go(1)} className={`${nav} right-4`} aria-label="Next"><LuChevronRight /></button>
          </>
        )}
      </div>
      <div className="flex gap-2 overflow-x-auto px-5 pb-5">
        {media.map((t, j) => (
          <button key={t.src} onClick={() => go(j - i)} aria-label={`Show ${j + 1}`}
            className={`relative h-14 w-20 flex-none overflow-hidden rounded ${j === i ? "ring-2 ring-white" : "opacity-50 hover:opacity-100"}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={t.video ? t.src.replace(/\.mp4$/, ".jpg") : t.src} alt="" loading="lazy" className="h-full w-full object-cover" />
            {t.video && <LuPlay className="absolute inset-0 m-auto text-white" />}
          </button>
        ))}
      </div>
    </div>
  );
}
