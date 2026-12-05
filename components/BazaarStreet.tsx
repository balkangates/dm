"use client";

/**
 * DampingVar Çarşı — ana sayfa sahnesi.
 * Her cephe GERÇEK bir işletme kaydına (BusinessRow) bağlıdır; kayıt yoksa cephe çizilmez.
 * Mağazaya girince /api/bazaar/[slug] verisiyle mevcut MenuCart (gerçek sepet + sipariş) açılır.
 * Fotoğraf: işletmenin coverImage'ı cam vitrinin içinde gösterilir; yoksa nötr iç mekân ışığı kullanılır.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import MenuCart from "@/components/MenuCart";
import type { BusinessRow } from "@/lib/data/types";
import type { Currency, Lang } from "@/lib/money";

type Style = { key: string; match: RegExp; sign: string; awning: [string, string]; stone: string; tag: string };
const STYLES: Style[] = [
  { key: "doner", match: /d[öo]ner|d[öo]ner/i, sign: "#7a1712", awning: ["#9c2a1f", "#e9dfcb"], stone: "#8a6f5a", tag: "Döner" },
  { key: "burger", match: /burger|hamburger/i, sign: "#c98a10", awning: ["#1d1d1b", "#c98a10"], stone: "#6b6258", tag: "Burger" },
  { key: "pizza", match: /pizza|italyan/i, sign: "#1f5a3a", awning: ["#1f5a3a", "#efe6d2"], stone: "#a08568", tag: "Pizza" },
  { key: "pide", match: /pide|kebap|kebab|lahmacun/i, sign: "#1c3f66", awning: ["#1c3f66", "#e6dcc6"], stone: "#9a7f66", tag: "Pide & Kebap" },
  { key: "cigkofte", match: /[çc]i[ğg]\s?k[öo]fte/i, sign: "#5b2a62", awning: ["#5b2a62", "#eadfcc"], stone: "#85705f", tag: "Çiğköfte" },
  { key: "kokorec", match: /kokore[çc]/i, sign: "#5a3a1a", awning: ["#5a3a1a", "#d9c8a6"], stone: "#7b6552", tag: "Kokoreç" },
  { key: "kuruyemis", match: /kuruyemi[şs]|kuruyemis|[çc]erez/i, sign: "#7a4a12", awning: ["#a8691c", "#efe3c8"], stone: "#8f7860", tag: "Kuruyemiş" },
  { key: "market", match: /market|bakkal|manav|s[üu]permarket/i, sign: "#14583f", awning: ["#14583f", "#f0e8d4"], stone: "#7e756a", tag: "Market" },
  { key: "kafe", match: /kafe|kahve|cafe|f[ıi]r[ıi]n|pasta|tatl[ıi]/i, sign: "#3b2b22", awning: ["#3b2b22", "#d8c7a8"], stone: "#8a7765", tag: "Kafe" },
];
const FALLBACK: Style = { key: "genel", match: /./, sign: "#24384c", awning: ["#24384c", "#e8dfcc"], stone: "#8a7d6d", tag: "Mağaza" };
const styleOf = (b: BusinessRow) => STYLES.find((s) => s.match.test(`${b.name} ${b.subCategory ?? ""} ${b.category}`)) ?? FALLBACK;

type Detail = {
  ok: boolean; slug: string; currency: Currency;
  business: Parameters<typeof MenuCart>[0]["business"];
  products: Parameters<typeof MenuCart>[0]["products"];
  campaigns: Parameters<typeof MenuCart>[0]["campaigns"];
  user: Parameters<typeof MenuCart>[0]["user"];
};

function Storefront({ b, onEnter, index }: { b: BusinessRow; onEnter: (b: BusinessRow, el: HTMLElement) => void; index: number }) {
  const s = styleOf(b);
  const open = b.acceptingOrders;
  return (
    <button
      type="button"
      onClick={(e) => onEnter(b, e.currentTarget)}
      aria-label={`${b.name} mağazasına gir`}
      className="bz-front group relative flex h-[420px] w-[272px] shrink-0 snap-center flex-col text-left"
      style={{ ["--stone" as string]: s.stone, ["--sign" as string]: s.sign, ["--aw1" as string]: s.awning[0], ["--aw2" as string]: s.awning[1], zIndex: 10 - index }}
    >
      {/* üst kat: taş cephe + cam */}
      <span className="bz-upper relative block h-[112px]">
        <span className="bz-win" /><span className="bz-win" /><span className="bz-win" />
      </span>
      {/* ışıklı tabela */}
      <span className="bz-sign relative z-[2] mx-3 -mt-1 flex h-[58px] items-center justify-between gap-2 px-4">
        <span className="min-w-0">
          <span className="block truncate font-display text-[1.12rem] font-extrabold leading-none tracking-[-0.02em] text-[#fff3d6]">{b.name}</span>
          <span className="mt-1 block truncate text-[0.68rem] font-medium text-[#fff3d6]/70">{s.tag} · {b.district}</span>
        </span>
        <span className="tabular shrink-0 rounded-[2px] bg-[#fff3d6] px-1.5 py-0.5 text-[0.7rem] font-semibold text-ink">★ {b.rating.toFixed(1)}</span>
      </span>
      {/* kanvas tente */}
      <span className="bz-awning relative z-[3] mx-1 block h-[34px]" />
      {/* vitrin + kapı */}
      <span className="bz-ground relative flex flex-1 gap-2 px-3 pb-0 pt-2">
        <span className="bz-glass relative block flex-1 overflow-hidden">
          {b.coverImage ? <img src={b.coverImage} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" /> : <span className="bz-interior absolute inset-0" />}
          <span className="bz-reflect absolute inset-0" />
          <span className="absolute inset-x-2 bottom-2 rounded-[2px] bg-ink/75 px-2 py-1 text-[0.68rem] font-semibold leading-tight text-white backdrop-blur-[2px]">
            {open ? "Sipariş alıyor" : "Şu an sipariş almıyor"}
          </span>
        </span>
        <span className="bz-door relative block w-[72px]">
          <span className="bz-door-leaf" />
          <span className="absolute inset-x-0 -top-0.5 text-center text-[0.62rem] font-bold text-[#fff3d6]">GİRİŞ</span>
        </span>
      </span>
      <span className="bz-plinth block h-3" />
    </button>
  );
}

export default function BazaarStreet({ businesses, lang, backdropUrl }: { businesses: BusinessRow[]; lang: Lang; backdropUrl?: string | null }) {
  const street = (businesses.length ? businesses : []).slice(0, 8);
  const rail = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const [sel, setSel] = useState<BusinessRow | null>(null);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const enter = useCallback((b: BusinessRow, el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setErr(null); setDetail(null);
    if (!reduce) setZoom({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
    window.setTimeout(() => setSel(b), reduce ? 0 : 520);
  }, []);

  const close = useCallback(() => { setSel(null); setZoom(null); setDetail(null); }, []);

  useEffect(() => {
    if (!sel) return;
    let live = true;
    fetch(`/api/bazaar/${encodeURIComponent(sel.slug)}`)
      .then((r) => r.json())
      .then((j: Detail & { error?: string }) => { if (live) (j.ok ? setDetail(j) : setErr(j.error ?? "Mağaza açılamadı.")); })
      .catch(() => live && setErr("Bağlantı hatası. Tekrar dene."));
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { live = false; window.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [sel, close]);

  const scroll = (d: number) => rail.current?.scrollBy({ left: d * 300, behavior: "smooth" });

  return (
    <section id="carsi" aria-label="DampingVar Çarşı" className="bz-scene relative overflow-hidden text-white">
      {backdropUrl ? <img src={backdropUrl} alt="" className="absolute inset-0 h-full w-full object-cover opacity-45" /> : null}
      <div className="bz-sky absolute inset-0" />
      <div className="relative mx-auto max-w-[1360px] px-4 pb-0 pt-10 sm:px-6 lg:pt-14">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-[640px]">
            <h1 className="font-display text-[clamp(2.2rem,5.4vw,4rem)] font-extrabold leading-[1] tracking-[-0.04em]">
              Alışveriş caddesine hoş geldin.
            </h1>
            <p className="mt-4 max-w-[52ch] text-[1.02rem] leading-relaxed text-white/75">
              Vitrine bak, kapıdan gir, menüyü gez, sepetini doldur. Her mağaza gerçek bir işletme kaydıdır; siparişin doğrudan işletmeye gider.
            </p>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => scroll(-1)} aria-label="Caddede sola git" className="bz-nav">‹</button>
            <button type="button" onClick={() => scroll(1)} aria-label="Caddede sağa git" className="bz-nav">›</button>
          </div>
        </div>

        <div
          ref={rail}
          className="bz-rail no-scrollbar relative mt-8 flex snap-x snap-mandatory items-end gap-0 overflow-x-auto pb-0 pt-4"
          style={zoom ? { transformOrigin: `${zoom.x}px ${zoom.y}px`, transform: "scale(2.6)", opacity: 0.1, transition: "transform 520ms cubic-bezier(.6,0,.2,1), opacity 520ms" } : { transition: "transform 300ms, opacity 300ms" }}
        >
          {street.length ? street.map((b, i) => <Storefront key={b.id} b={b} index={i} onEnter={enter} />) : (
            <div className="w-full rounded-[4px] border border-white/20 bg-white/5 p-8 text-center">
              <p className="font-display text-xl font-bold">Çarşıda henüz açık mağaza yok.</p>
              <p className="mt-2 text-[0.9rem] text-white/70">İlk mağazayı sen aç; kayıt olan işletme bu caddede cephesiyle görünür.</p>
              <Link href="/isletme-kur" className="mt-4 inline-block rounded-[3px] bg-accent px-4 py-2.5 text-[0.9rem] font-semibold text-white">İşletmemi çarşıya ekle</Link>
            </div>
          )}
        </div>
        <div className="bz-pavement h-10" aria-hidden />
      </div>

      {sel ? (
        <div role="dialog" aria-modal="true" aria-label={`${sel.name} mağazası`} className="fixed inset-0 z-[80] flex items-end justify-center bg-ink/70 sm:items-center sm:p-6">
          <div className="bz-enter flex max-h-[94vh] w-full max-w-[1040px] flex-col overflow-hidden bg-canvas text-ink sm:rounded-[6px]">
            <div className="bz-storehead relative shrink-0 px-5 py-4 text-white" style={{ background: styleOf(sel).sign }}>
              <div className="flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="truncate font-display text-[1.4rem] font-extrabold leading-tight">{sel.name}</p>
                  <p className="truncate text-[0.8rem] text-white/75">{sel.district}, {sel.city} · ★ {sel.rating.toFixed(1)} ({sel.reviewCount})</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Link href={`/isletme/${sel.slug}`} className="hidden rounded-[3px] border border-white/40 px-3 py-2 text-[0.82rem] font-semibold sm:inline-block">Mağaza sayfası</Link>
                  <button type="button" onClick={close} className="rounded-[3px] bg-white px-3 py-2 text-[0.82rem] font-semibold text-ink">Caddeye dön</button>
                </div>
              </div>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
              {err ? <p role="alert" className="rounded-[4px] border border-danger/40 bg-danger-soft p-4 text-[0.9rem] text-danger">{err}</p>
                : !detail ? <p aria-live="polite" className="p-6 text-center text-[0.9rem] text-muted">Mağaza açılıyor…</p>
                : detail.products.length === 0 ? <p className="p-6 text-center text-[0.9rem] text-muted">Bu mağazanın henüz yayında ürünü yok.</p>
                : <MenuCart embedded business={detail.business} products={detail.products} campaigns={detail.campaigns} user={detail.user} currency={detail.currency} lang={lang} />}
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
