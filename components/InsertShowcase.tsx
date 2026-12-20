"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { OfferCard } from "@/lib/queries";

/** Kaydırılabilir insert/katalog galerisi + tam ekran lightbox. */
function InsertGallery({ images, alt }: { images: string[]; alt: string }) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [lightbox, setLightbox] = useState<number | null>(null);

  const go = useCallback(
    (dir: 1 | -1) => {
      const el = track.current;
      if (!el) return;
      const next = Math.min(images.length - 1, Math.max(0, index + dir));
      el.scrollTo({ left: next * el.clientWidth, behavior: "smooth" });
      setIndex(next);
    },
    [index, images.length]
  );

  useEffect(() => {
    if (lightbox === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightbox(null);
      if (e.key === "ArrowRight") setLightbox((i) => (i === null ? i : Math.min(images.length - 1, i + 1)));
      if (e.key === "ArrowLeft") setLightbox((i) => (i === null ? i : Math.max(0, i - 1)));
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [lightbox, images.length]);

  return (
    <div className="relative bg-canvas">
      <div
        ref={track}
        onScroll={(e) => {
          const el = e.currentTarget;
          setIndex(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
        }}
        className="flex snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {images.map((src, i) => (
          <button
            key={src}
            type="button"
            onClick={() => setLightbox(i)}
            className="aspect-[4/5] w-full shrink-0 snap-center cursor-zoom-in"
            aria-label={`${alt} — görsel ${i + 1}/${images.length}, büyüt`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt={`${alt} ${i + 1}`} loading="lazy" className="h-full w-full object-cover" />
          </button>
        ))}
      </div>

      {images.length > 1 ? (
        <>
          <button type="button" onClick={() => go(-1)} disabled={index === 0} aria-label="Önceki görsel"
            className="absolute left-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-ink/70 text-white disabled:opacity-30">‹</button>
          <button type="button" onClick={() => go(1)} disabled={index === images.length - 1} aria-label="Sonraki görsel"
            className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-ink/70 text-white disabled:opacity-30">›</button>
          <span className="absolute bottom-2 right-2 rounded-[3px] bg-ink/70 px-2 py-0.5 text-[0.7rem] font-semibold text-white">
            {index + 1} / {images.length}
          </span>
        </>
      ) : null}

      {lightbox !== null ? (
        <div role="dialog" aria-modal="true" aria-label={alt} onClick={() => setLightbox(null)}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={images[lightbox]} alt={`${alt} ${lightbox + 1}`} onClick={(e) => e.stopPropagation()}
            className="max-h-[92vh] max-w-[96vw] object-contain" />
          <button type="button" onClick={() => setLightbox(null)} aria-label="Kapat"
            className="absolute right-4 top-4 h-10 w-10 rounded-full bg-white/15 text-xl text-white">×</button>
          {images.length > 1 ? (
            <>
              <button type="button" onClick={(e) => { e.stopPropagation(); setLightbox(Math.max(0, lightbox - 1)); }} aria-label="Önceki"
                className="absolute left-4 top-1/2 h-11 w-11 -translate-y-1/2 rounded-full bg-white/15 text-2xl text-white">‹</button>
              <button type="button" onClick={(e) => { e.stopPropagation(); setLightbox(Math.min(images.length - 1, lightbox + 1)); }} aria-label="Sonraki"
                className="absolute right-4 top-1/2 h-11 w-11 -translate-y-1/2 rounded-full bg-white/15 text-2xl text-white">›</button>
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function CouponButton({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt("Kupon kodunu kopyala:", code);
    }
  }
  return (
    <button type="button" onClick={copy}
      className="flex w-full items-center justify-between gap-2 rounded-[3px] border-2 border-dashed border-accent/60 bg-accent/5 px-3 py-2 text-left">
      <span className="min-w-0">
        <span className="block text-[0.66rem] font-semibold uppercase tracking-[0.12em] text-muted">Kupon kodu</span>
        <span className="block truncate font-mono text-[0.95rem] font-bold text-ink">{code}</span>
      </span>
      <span className="shrink-0 rounded-[3px] bg-accent px-2.5 py-1 text-[0.74rem] font-bold text-white" aria-live="polite">
        {copied ? "Kopyalandı!" : "Kopyala"}
      </span>
    </button>
  );
}

function daysLeft(iso: string | null): number | null {
  if (!iso) return null;
  const d = Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000);
  return Number.isFinite(d) ? d : null;
}

export default function InsertShowcase({ offers }: { offers: OfferCard[] }) {
  if (!offers.length) {
    return (
      <div className="rounded-[4px] border-2 border-dashed border-line p-10 text-center">
        <p className="font-display text-[1.1rem] font-bold">Şu an yayında kampanya yok</p>
        <p className="mt-1 text-[0.88rem] text-muted">Filtreyi temizle ya da ilk kampanyayı sen ekle.</p>
      </div>
    );
  }
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {offers.map((o) => {
        const images = o.insertImages.length ? o.insertImages : o.imageUrl ? [o.imageUrl] : [];
        const left = daysLeft(o.endsAt);
        return (
          <article key={o.id} className="card flex flex-col overflow-hidden p-0">
            <header className="flex items-center justify-between gap-3 px-4 py-3">
              <p className="truncate font-display text-[0.98rem] font-bold text-ink">{o.brand}</p>
              {o.discountRate ? (
                <span className="tabular shrink-0 rounded-[3px] bg-accent px-2.5 py-1 text-[0.82rem] font-bold text-white">%{o.discountRate} İndirim</span>
              ) : null}
            </header>

            {images.length ? <InsertGallery images={images} alt={`${o.brand} — ${o.title}`} /> : null}

            <div className="flex flex-1 flex-col gap-3 p-4">
              <h3 className="line-clamp-2 text-[0.95rem] font-semibold leading-snug text-ink">{o.title}</h3>
              {left !== null ? (
                <p className="text-[0.76rem] text-muted">{left <= 0 ? "Bugün son gün" : `${left} gün kaldı`}</p>
              ) : null}
              {o.couponCode ? <CouponButton code={o.couponCode} /> : null}
              <div className="mt-auto">
                <a
                  href={`/api/affiliate?offer_id=${o.id}`}
                  target="_blank"
                  rel="noopener noreferrer sponsored"
                  className="flex w-full items-center justify-center rounded-[3px] bg-ink px-4 py-3 text-[0.92rem] font-bold text-white hover:bg-accent"
                >
                  Markada Fırsata Git →
                </a>
                <p className="mt-2 text-[0.68rem] leading-snug text-muted">Takip bağlantısı içerir; DampingVar yönlendirmeden komisyon alabilir.</p>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
