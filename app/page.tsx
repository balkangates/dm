import Link from "next/link";
import { currentUser } from "@/lib/session";
import { getLocale } from "@/lib/locale";
import { PublicShell, type SessionLite } from "@/components/Shell";
import InsertShowcase from "@/components/InsertShowcase";
import { bumpOfferImpressions, listOffers } from "@/lib/queries";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Dijital İnsert & Marka Kampanyaları",
  description: "Markaların güncel kampanya ve insertleri tek yerde. Alışveriş doğrudan markanın sitesinde tamamlanır.",
};

type SP = Record<string, string | string[] | undefined>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const fold = (s: string) => s.toLocaleLowerCase("tr-TR");

export default async function HomePage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const q = first(sp.q).trim().slice(0, 80);
  const cat = first(sp.kategori).trim().slice(0, 40);
  const notice = first(sp["fırsat"]);

  const [user, locale, all] = await Promise.all([currentUser(), getLocale(), listOffers({ limit: 120 })]);

  const categories = Array.from(new Set(all.map((o) => o.category))).sort();
  const offers = all.filter((o) => {
    if (cat && o.category !== cat) return false;
    if (!q) return true;
    return fold(`${o.brand} ${o.title} ${o.category}`).includes(fold(q));
  });
  await bumpOfferImpressions(offers.slice(0, 60).map((o) => o.id));

  const session: SessionLite = user
    ? { id: user.id, name: user.name, email: user.email, role: user.role, businessId: user.businessId, referralCode: user.referralCode }
    : null;
  const addHref = user?.role === "BUSINESS" ? "/panel" : "/kayit?tip=isletme";
  const chip = (active: boolean) =>
    `rounded-full border-2 px-3 py-1 text-[0.8rem] font-semibold ${active ? "border-accent bg-accent text-white" : "border-line bg-surface text-ink hover:border-accent"}`;

  return (
    <PublicShell user={session} lang={locale.lang} currency={locale.currency} country={locale.country}>
      <section className="border-b border-line bg-ink text-white">
        <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 lg:py-16">
          <h1 className="font-display text-[clamp(2rem,5vw,3.6rem)] font-extrabold leading-[1.02] tracking-[-0.03em]">
            Marka kampanyaları ve <span className="text-accent">dijital insertler</span>
          </h1>
          <p className="mt-4 max-w-[56ch] text-[1rem] leading-relaxed text-white/70">
            Güncel indirimleri ve katalogları incele, fırsata markanın kendi sitesinden devam et.
          </p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <form action="/" method="get" className="flex flex-1 gap-2" role="search">
              {cat ? <input type="hidden" name="kategori" value={cat} /> : null}
              <input
                name="q"
                defaultValue={q}
                placeholder="Marka veya kampanya ara…"
                aria-label="Kampanya ara"
                className="w-full rounded-[3px] border-2 border-white/20 bg-white/10 px-4 py-3 text-[0.95rem] text-white placeholder:text-white/50 focus:border-accent focus:outline-none"
              />
              <button type="submit" className="rounded-[3px] bg-accent px-5 text-[0.9rem] font-bold text-white">Ara</button>
            </form>
            <Link href={addHref} className="inline-flex items-center justify-center rounded-[3px] border-2 border-white px-5 py-3 text-[0.9rem] font-bold text-white hover:bg-white hover:text-ink">
              Ücretsiz Kampanya / İnsert Ekle
            </Link>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6">
        {notice ? (
          <p role="status" className="mb-5 rounded-[3px] border-2 border-line bg-surface px-4 py-3 text-[0.88rem] text-muted">
            Bu kampanya şu an açılamadı (süresi dolmuş ya da yayından kaldırılmış olabilir). Vitrindeki diğer fırsatlara göz atabilirsin.
          </p>
        ) : null}

        <nav aria-label="Kategoriler" className="mb-6 flex flex-wrap gap-2">
          <Link href={q ? `/?q=${encodeURIComponent(q)}` : "/"} className={chip(!cat)}>Tümü</Link>
          {categories.map((c) => (
            <Link key={c} href={`/?kategori=${encodeURIComponent(c)}${q ? `&q=${encodeURIComponent(q)}` : ""}`} className={chip(cat === c)}>{c}</Link>
          ))}
        </nav>

        <InsertShowcase offers={offers} />

        <p className="mt-12 text-[0.82rem] leading-relaxed text-muted">
          DampingVar bir marka insert ve kampanya vitrinidir; alışveriş ve ödeme doğrudan ilgili markanın kendi sitesinde gerçekleşir.
        </p>
      </div>
    </PublicShell>
  );
}
