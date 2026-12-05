import Link from "next/link";
import { notFound } from "next/navigation";
import {
  BadgeCheck, MapPin, Clock, Star, Bike, ShoppingBag, Store,
  Building2, Phone, ChevronLeft, Truck, PackageCheck, CalendarClock,
} from "lucide-react";
import { getSelectedLocation, formatDistance, formatPrice } from "@/lib/location";
import { getBrandBySlug, getBrandsWithBranches, getBrandProducts, getBrandReviews } from "@/lib/data";
import { AddToCartButton } from "@/components/ActionButtons";
import { db } from "@/db";
import { campaigns } from "@/db/schema";
import { eq, and } from "drizzle-orm";

export const dynamic = "force-dynamic";

export default async function StorePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const brand = await getBrandBySlug(slug);
  if (!brand) notFound();

  const location = await getSelectedLocation();
  const allBrands = await getBrandsWithBranches(location);
  const data = allBrands.find((b) => b.brand.id === brand.id);
  const branches = data?.branches ?? [];
  const products = await getBrandProducts(brand.id);
  const reviews = await getBrandReviews(brand.id);
  const brandCampaigns = await db
    .select()
    .from(campaigns)
    .where(and(eq(campaigns.brandId, brand.id), eq(campaigns.isActive, true)));

  const categories = [...new Set(products.map((p) => p.category))];
  const servingBranches = branches.filter((b) => b.servesAddress);
  const defaultBranch = servingBranches[0] ?? branches[0] ?? null;

  return (
    <div className="mx-auto max-w-7xl px-4 pb-4 pt-6 sm:px-6">
      <Link href="/" className="flex items-center gap-1.5 text-sm font-bold text-ink-soft transition hover:text-flame">
        <ChevronLeft className="h-4 w-4" /> Çarşıya dön
      </Link>

      {/* Kapak */}
      <div className="relative mt-4 h-64 overflow-hidden rounded-[2rem] shadow-card sm:h-80">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={brand.coverImage} alt={brand.name} className="h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/25 to-transparent" />
        <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex items-center gap-1 rounded-full bg-white/95 px-3 py-1 text-[11px] font-extrabold text-ink">
                <Store className="h-3 w-3 text-flame" /> Sanal Mağaza
              </span>
              {brand.isVerified && (
                <span className="flex items-center gap-1 rounded-full bg-leaf px-3 py-1 text-[11px] font-extrabold text-white">
                  <BadgeCheck className="h-3 w-3" /> Doğrulanmış işletme
                </span>
              )}
              <span className="flex items-center gap-1 rounded-full bg-white/95 px-3 py-1 text-[11px] font-extrabold text-ink">
                <Star className="h-3 w-3 fill-gold text-gold" /> {brand.rating} ({brand.reviewCount} değerlendirme)
              </span>
            </div>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">{brand.name}</h1>
            <p className="mt-1 max-w-xl text-sm text-white/85">{brand.description}</p>
          </div>
        </div>
      </div>

      {/* Teslimat seçenekleri */}
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <div className="flex items-center gap-3 rounded-2xl border border-line bg-white p-4 shadow-card">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-flame-soft text-flame"><Truck className="h-5 w-5" /></span>
          <div>
            <p className="text-sm font-extrabold">Adrese Teslim</p>
            <p className="text-xs text-ink-soft">{defaultBranch ? `${formatPrice(defaultBranch.deliveryFee)} · ~${defaultBranch.etaMinutes ?? "—"} dk` : "Şube seç"}</p>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-2xl border border-line bg-white p-4 shadow-card">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-flame-soft text-flame"><ShoppingBag className="h-5 w-5" /></span>
          <div>
            <p className="text-sm font-extrabold">Gel-Al</p>
            <p className="text-xs text-ink-soft">Şubeden teslim al, ücret yok</p>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-2xl border border-line bg-white p-4 shadow-card">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-flame-soft text-flame"><CalendarClock className="h-5 w-5" /></span>
          <div>
            <p className="text-sm font-extrabold">Rezerve</p>
            <p className="text-xs text-ink-soft">Siparişini önceden planla</p>
          </div>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        {/* Sol: ürünler */}
        <div className="lg:col-span-2">
          {brandCampaigns.length > 0 && (
            <div className="mb-6 space-y-3">
              {brandCampaigns.map((c) => (
                <div key={c.id} className="flex items-center gap-4 rounded-2xl bg-flame-soft p-4">
                  <span className="rounded-full bg-flame px-3 py-1.5 text-xs font-extrabold text-white">
                    {c.discountType === "percent" ? `%${c.discountValue}` : c.discountType === "free_delivery" ? "Ücretsiz teslimat" : `${c.discountValue} ₺`}
                  </span>
                  <div>
                    <p className="text-sm font-extrabold">{c.title}</p>
                    <p className="text-xs text-ink-soft">{c.description}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {categories.map((cat) => (
            <div key={cat} className="mb-8">
              <h2 className="text-xl font-extrabold tracking-tight">{cat}</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {products
                  .filter((p) => p.category === cat)
                  .map((p) => (
                    <div key={p.id} className="group overflow-hidden rounded-3xl border border-line bg-white shadow-card transition hover:shadow-lift">
                      <div className="relative h-40 overflow-hidden">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={p.image} alt={p.name} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" loading="lazy" />
                        {p.oldPrice && (
                          <span className="absolute left-3 top-3 rounded-full bg-flame px-2.5 py-1 text-[11px] font-extrabold text-white">
                            %{Math.round((1 - parseFloat(p.price) / parseFloat(p.oldPrice)) * 100)} indirim
                          </span>
                        )}
                      </div>
                      <div className="p-4">
                        <p className="text-sm font-extrabold">{p.name}</p>
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-ink-soft">{p.description}</p>
                        <div className="mt-3 flex items-center justify-between gap-2">
                          <div>
                            {p.oldPrice && <p className="text-xs font-semibold text-ink-soft line-through">{formatPrice(p.oldPrice)}</p>}
                            <p className="text-base font-extrabold text-flame">{formatPrice(p.price)}</p>
                          </div>
                          <AddToCartButton
                            productId={p.id}
                            brandId={brand.id}
                            brandSlug={brand.slug}
                            brandName={brand.name}
                            productName={p.name}
                            price={parseFloat(p.price)}
                            image={p.image}
                            branchId={defaultBranch?.branchId ?? null}
                            branchName={defaultBranch?.branchName ?? null}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          ))}

          {/* Değerlendirmeler */}
          <div className="mt-4">
            <h2 className="text-xl font-extrabold tracking-tight">Müşteri değerlendirmeleri</h2>
            {reviews.length === 0 ? (
              <p className="mt-3 text-sm text-ink-soft">Henüz değerlendirme yok.</p>
            ) : (
              <div className="mt-4 space-y-3">
                {reviews.map((r) => (
                  <div key={r.review.id} className="rounded-2xl border border-line bg-white p-4 shadow-card">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-extrabold">{r.userName}</p>
                      <span className="flex items-center gap-0.5">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star key={i} className={`h-3.5 w-3.5 ${i < r.review.rating ? "fill-gold text-gold" : "text-line"}`} />
                        ))}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm text-ink-soft">{r.review.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Sağ: şube seçimi + tedarikçi bilgisi */}
        <aside className="space-y-5">
          <div className="rounded-3xl border border-line bg-white p-5 shadow-card">
            <h2 className="flex items-center gap-2 text-base font-extrabold">
              <MapPin className="h-5 w-5 text-flame" /> Siparişini hangi şube hazırlayacak?
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-ink-soft">
              {location.neighborhoodName
                ? `Adresin: ${location.districtName} / ${location.neighborhoodName}. Sistem, adresine hizmet verebilen şubeleri mesafeye göre sıralar.`
                : "Konum seçersen adresine hizmet verebilen şubeler öncelikli listelenir."}
            </p>

            <div className="mt-4 space-y-3">
              {branches.map((b) => (
                <div
                  key={b.branchId}
                  className={`rounded-2xl border p-4 ${b.servesAddress ? "border-leaf/40 bg-leaf-soft/50" : "border-line bg-paper"}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-extrabold leading-tight">{b.branchName}</p>
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${b.isOpen && b.acceptsOrders ? "bg-leaf text-white" : "bg-red-100 text-red-600"}`}>
                      {b.isOpen && b.acceptsOrders ? "Siparişe açık" : "Kapalı"}
                    </span>
                  </div>
                  <p className="mt-1 flex items-center gap-1 text-xs text-ink-soft">
                    <Building2 className="h-3.5 w-3.5" /> {b.businessName}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 text-xs text-ink-soft">
                    <MapPin className="h-3.5 w-3.5" />
                    {b.districtName}{b.neighborhoodName ? ` / ${b.neighborhoodName}` : ""}
                    {b.distanceKm != null && ` · ${formatDistance(b.distanceKm)}`}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {b.servesAddress ? (
                      <span className="rounded-full bg-leaf px-2.5 py-1 text-[10px] font-extrabold text-white">Adrese teslimat uygun</span>
                    ) : (
                      <span className="rounded-full bg-cream px-2.5 py-1 text-[10px] font-extrabold text-ink-soft">Bu adrese teslimat kapsamı dışında</span>
                    )}
                    {b.etaMinutes != null && b.servesAddress && (
                      <span className="flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[10px] font-extrabold text-ink-soft">
                        <Clock className="h-3 w-3" /> ~{b.etaMinutes} dk
                      </span>
                    )}
                    <span className="rounded-full bg-white px-2.5 py-1 text-[10px] font-extrabold text-ink-soft">
                      Teslimat {formatPrice(b.deliveryFee)}
                    </span>
                  </div>
                  {b.phone && (
                    <p className="mt-2 flex items-center gap-1 text-xs font-semibold text-ink-soft">
                      <Phone className="h-3.5 w-3.5" /> {b.phone}
                    </p>
                  )}
                </div>
              ))}
              {branches.length === 0 && (
                <p className="rounded-2xl bg-cream p-4 text-sm text-ink-soft">
                  Bu marka için aktif tedarik anlaşması olan şube bulunamadı.
                </p>
              )}
            </div>
          </div>

          <div className="rounded-3xl border border-line bg-white p-5 shadow-card">
            <h2 className="flex items-center gap-2 text-base font-extrabold">
              <PackageCheck className="h-5 w-5 text-flame" /> Tedarikçi bilgisi
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              <strong className="text-ink">{brand.name}</strong> sanal mağazası, siparişleri anlaşmalı fiziksel
              işletmelerden karşılar. Siparişin hangi işletmeden hazırlanacağı sipariş özetinde açıkça gösterilir.
            </p>
            <ul className="mt-3 space-y-2 text-xs text-ink-soft">
              <li className="flex items-center gap-2"><Bike className="h-4 w-4 text-flame" /> Kurye: DampingVar ağı, işletme kuryesi veya anlaşmalı kurye</li>
              <li className="flex items-center gap-2"><Clock className="h-4 w-4 text-flame" /> Hazırlık süresi şubeye göre değişir</li>
            </ul>
            <Link
              href="/sepet"
              className="mt-4 flex items-center justify-center gap-2 rounded-full bg-flame px-5 py-3 text-sm font-extrabold text-white transition hover:bg-flame-dark"
            >
              <ShoppingBag className="h-4 w-4" /> Sepete git
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
