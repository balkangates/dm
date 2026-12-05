import Link from "next/link";
import {
  Building2, Store, Handshake, PackageSearch, PackageCheck,
  MapPin, Clock, Bike, ShieldCheck,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/db";
import {
  physicalBusinesses, businessBranches, supplierAgreements, virtualBrands,
  products, orders, districts, neighborhoods,
} from "@/db/schema";
import { eq, desc, inArray } from "drizzle-orm";
import { toggleProductAvailability, setBranchOrderStatus } from "./actions";
import { formatPrice } from "@/lib/location";

export const dynamic = "force-dynamic";

export default async function BusinessPage() {
  const user = await getCurrentUser();
  if (!user || (user.role !== "business" && user.role !== "admin")) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
        <Building2 className="h-16 w-16 text-line" />
        <h1 className="mt-5 text-2xl font-extrabold">İşletme yetkisi gerekli</h1>
        <p className="mt-2 text-sm text-ink-soft">İşletme paneline erişmek için işletme hesabıyla giriş yapmalısın.</p>
        <Link href="/giris" className="mt-6 rounded-full bg-flame px-6 py-3 text-sm font-extrabold text-white transition hover:bg-flame-dark">
          Giriş yap
        </Link>
      </div>
    );
  }

  // İşletmenin fiziksel işletmeleri ve şubeleri
  const businesses = await db
    .select()
    .from(physicalBusinesses)
    .where(user.role === "admin" ? eq(physicalBusinesses.id, physicalBusinesses.id) : eq(physicalBusinesses.ownerUserId, user.id));

  const businessIds = businesses.map((b) => b.id);
  const branches = businessIds.length
    ? await db
        .select({ b: businessBranches, d: districts, n: neighborhoods })
        .from(businessBranches)
        .leftJoin(districts, eq(businessBranches.districtId, districts.id))
        .leftJoin(neighborhoods, eq(businessBranches.neighborhoodId, neighborhoods.id))
        .where(inArray(businessBranches.businessId, businessIds))
    : [];
  const branchIds = branches.map((x) => x.b.id);

  const agreements = branchIds.length
    ? await db
        .select({ a: supplierAgreements, brand: virtualBrands, branch: businessBranches })
        .from(supplierAgreements)
        .innerJoin(virtualBrands, eq(supplierAgreements.brandId, virtualBrands.id))
        .innerJoin(businessBranches, eq(supplierAgreements.branchId, businessBranches.id))
        .where(inArray(supplierAgreements.branchId, branchIds))
    : [];

  const branchOrders = branchIds.length
    ? await db
        .select({ o: orders, brand: virtualBrands })
        .from(orders)
        .innerJoin(virtualBrands, eq(orders.brandId, virtualBrands.id))
        .where(inArray(orders.branchId, branchIds))
        .orderBy(desc(orders.createdAt))
        .limit(15)
    : [];

  const brandIds = [...new Set(agreements.map((a) => a.brand.id))];
  const brandProducts = brandIds.length
    ? await db.select().from(products).where(inArray(products.brandId, brandIds)).orderBy(products.name)
    : [];

  return (
    <div className="mx-auto max-w-7xl px-4 pb-4 pt-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.18em] text-flame">
            <Building2 className="h-4 w-4" /> İşletme paneli
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight">İşletmeni DampingVar'a taşı</h1>
          <p className="mt-2 max-w-xl text-sm text-ink-soft">
            Sanal markana bağlan, fiziksel şubelerini tedarikçi olarak yönet, siparişleri hazırla ve kurye ile teslim et.
          </p>
        </div>
        <span className="rounded-full bg-ink px-4 py-2 text-xs font-extrabold text-white">{user.name}</span>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        {/* Şubeler */}
        <section className="rounded-3xl border border-line bg-white p-6 shadow-card">
          <h2 className="flex items-center gap-2 text-base font-extrabold"><Store className="h-5 w-5 text-flame" /> Fiziksel şubelerim</h2>
          <div className="mt-4 space-y-3">
            {branches.map(({ b, d, n }) => (
              <div key={b.id} className="rounded-2xl bg-paper p-4">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-extrabold">{b.name}</p>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-extrabold ${b.isOpen && b.acceptsOrders ? "bg-leaf-soft text-leaf" : "bg-red-100 text-red-600"}`}>
                    {b.isOpen && b.acceptsOrders ? "Siparişe açık" : "Kapalı"}
                  </span>
                </div>
                <p className="mt-1 flex items-center gap-1 text-xs text-ink-soft">
                  <MapPin className="h-3.5 w-3.5" /> {b.addressLine}
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] font-bold text-ink-soft">
                  <span className="flex items-center gap-1 rounded-full bg-white px-2.5 py-1"><Clock className="h-3 w-3" /> Hazırlık {b.prepTimeMinutes} dk</span>
                  <span className="rounded-full bg-white px-2.5 py-1">Teslimat {formatPrice(b.deliveryFee)}</span>
                  <span className="rounded-full bg-white px-2.5 py-1">Min. {formatPrice(b.minOrder)}</span>
                  <span className="rounded-full bg-white px-2.5 py-1">{(b.serviceNeighborhoodIds ?? []).length} mahalleye hizmet</span>
                </div>
                {d && n && <p className="mt-2 text-xs font-semibold text-ink-soft">{d.name} / {n.name}</p>}
              </div>
            ))}
            {branches.length === 0 && (
              <p className="rounded-2xl bg-cream p-4 text-sm text-ink-soft">
                Henüz şuben yok. Admin panelinden işletme kaydın oluşturulabilir.
              </p>
            )}
          </div>
        </section>

        {/* Tedarik anlaşmaları */}
        <section className="rounded-3xl border border-line bg-white p-6 shadow-card">
          <h2 className="flex items-center gap-2 text-base font-extrabold"><Handshake className="h-5 w-5 text-flame" /> Tedarik anlaşmalarım</h2>
          <div className="mt-4 space-y-3">
            {agreements.map(({ a, brand, branch }) => (
              <div key={a.id} className="rounded-2xl bg-paper p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-extrabold">{brand.name}</p>
                    <p className="text-xs text-ink-soft">{branch.name}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-extrabold ${a.status === "active" ? "bg-leaf-soft text-leaf" : a.status === "pending" ? "bg-amber-100 text-amber-700" : "bg-red-100 text-red-600"}`}>
                    {a.status === "active" ? "Aktif tedarikçi" : a.status === "pending" ? "Onay bekliyor" : a.status}
                  </span>
                </div>
                <p className="mt-2 text-xs text-ink-soft">
                  Hazırlık {a.prepTimeMinutes} dk · Teslimat yarıçapı {a.deliveryRadiusKm} km
                  {a.startDate && a.endDate ? ` · ${a.startDate} – ${a.endDate}` : ""}
                </p>
              </div>
            ))}
            {agreements.length === 0 && (
              <p className="rounded-2xl bg-cream p-4 text-sm text-ink-soft">
                Henüz tedarik anlaşman yok. Anlaşma onaylanmadan aktif tedarikçi olarak gösterilmezsin.
              </p>
            )}
          </div>
        </section>

        {/* Siparişler */}
        <section className="rounded-3xl border border-line bg-white p-6 shadow-card">
          <h2 className="flex items-center gap-2 text-base font-extrabold"><PackageSearch className="h-5 w-5 text-flame" /> Şubeme gelen siparişler</h2>
          <div className="mt-4 space-y-2.5">
            {branchOrders.map(({ o, brand }) => (
              <form key={o.id} action={setBranchOrderStatus} className="flex flex-wrap items-center gap-2 rounded-2xl bg-paper p-3.5">
                <input type="hidden" name="id" value={o.id} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-extrabold">#{o.orderNo} · {brand.name}</p>
                  <p className="text-xs text-ink-soft">
                    {formatPrice(o.total)} · {o.deliveryType === "pickup" ? "Gel-Al" : "Teslimat"} · {new Date(o.createdAt).toLocaleString("tr-TR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}
                  </p>
                </div>
                <select name="status" defaultValue={o.status} className="rounded-xl border border-line bg-white px-2.5 py-1.5 text-xs font-bold outline-none">
                  <option value="received">Sipariş alındı</option>
                  <option value="sent_to_supplier">Tedarikçiye iletildi</option>
                  <option value="preparing">Hazırlanıyor</option>
                  <option value="courier_assigned">Kurye atanıyor</option>
                  <option value="courier_picked">Kurye teslim aldı</option>
                  <option value="on_the_way">Yolda</option>
                  <option value="delivered">Teslim edildi</option>
                  <option value="cancelled">İptal edildi</option>
                </select>
                <button className="rounded-full bg-ink px-3 py-2 text-[11px] font-extrabold text-white transition hover:bg-night-soft">Güncelle</button>
              </form>
            ))}
            {branchOrders.length === 0 && (
              <p className="rounded-2xl bg-cream p-4 text-sm text-ink-soft">Şubene henüz sipariş düşmedi.</p>
            )}
          </div>
        </section>

        {/* Ürünler */}
        <section className="rounded-3xl border border-line bg-white p-6 shadow-card">
          <h2 className="flex items-center gap-2 text-base font-extrabold"><PackageCheck className="h-5 w-5 text-flame" /> Ürün ve stok durumu</h2>
          <div className="mt-4 space-y-2.5">
            {brandProducts.map((p) => (
              <form key={p.id} action={toggleProductAvailability} className="flex items-center gap-3 rounded-2xl bg-paper p-3">
                <input type="hidden" name="id" value={p.id} />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.image} alt={p.name} className="h-11 w-11 shrink-0 rounded-xl object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-extrabold">{p.name}</p>
                  <p className="text-xs text-ink-soft">{formatPrice(p.price)} · Stok: {p.stock}</p>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold ${p.isAvailable ? "bg-leaf-soft text-leaf" : "bg-red-100 text-red-600"}`}>
                  {p.isAvailable ? "Mevcut" : "Tükendi"}
                </span>
                <button className="rounded-full bg-ink px-3 py-2 text-[11px] font-extrabold text-white transition hover:bg-night-soft">
                  {p.isAvailable ? "Tükendi işaretle" : "Mevcut yap"}
                </button>
              </form>
            ))}
            {brandProducts.length === 0 && (
              <p className="rounded-2xl bg-cream p-4 text-sm text-ink-soft">Anlaşmalı markana ait ürün bulunamadı.</p>
            )}
          </div>
        </section>
      </div>

      <div className="mt-6 flex items-start gap-2 rounded-3xl bg-leaf-soft p-5 text-sm text-leaf">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" />
        <p>
          <strong>Sipariş yönlendirme:</strong> Siparişler yalnızca mesafeye göre değil; adrese hizmet verebilme,
          ürün bulunabilirliği, aktif tedarik anlaşması, sipariş kabul durumu ve hazırlık kapasitesine göre yönlendirilir.
          Uygun şube bulunamazsa müşteriye alternatif sunulur.
        </p>
      </div>

      <div className="mt-4 flex items-center gap-2 rounded-3xl bg-cream p-5 text-sm text-ink-soft">
        <Bike className="h-5 w-5 shrink-0 text-flame" />
        <p>Kurye durumu: işletme kuryesi, DampingVar kurye ağı ve anlaşmalı üçüncü taraf kurye seçenekleri sipariş akışına bağlıdır.</p>
      </div>
    </div>
  );
}
