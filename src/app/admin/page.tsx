import Link from "next/link";
import {
  ShieldCheck, MapPin, Store, Building2, Handshake, Trophy, ListChecks,
  Scale, PackageSearch, Bike, Plus, Check, X,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/db";
import {
  provinces, districts, neighborhoods, virtualBrands, businessBranches,
  physicalBusinesses, supplierAgreements, districtCompetitions, scoringRules,
  orders, couriers, tasks,
} from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import {
  addProvince, addDistrict, addNeighborhood, toggleBrandActive,
  setAgreementStatus, createCompetition, createTask, updateScoringRule, setOrderStatus,
} from "./actions";
import { formatPrice } from "@/lib/location";

export const dynamic = "force-dynamic";

const inputClass = "w-full rounded-xl border border-line bg-paper px-3 py-2 text-xs font-semibold outline-none focus:border-flame";
const btnClass = "flex items-center gap-1 rounded-full bg-ink px-3 py-2 text-[11px] font-extrabold text-white transition hover:bg-night-soft";

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
        <ShieldCheck className="h-16 w-16 text-line" />
        <h1 className="mt-5 text-2xl font-extrabold">Admin yetkisi gerekli</h1>
        <p className="mt-2 text-sm text-ink-soft">Admin paneline erişmek için admin hesabıyla giriş yapmalısın.</p>
        <Link href="/giris" className="mt-6 rounded-full bg-flame px-6 py-3 text-sm font-extrabold text-white transition hover:bg-flame-dark">
          Giriş yap
        </Link>
      </div>
    );
  }

  const [provinceRows, districtRows, neighborhoodRows, brandRows, branchRows, agreementRows, competitionRows, ruleRows, orderRows, courierRows, taskRows] =
    await Promise.all([
      db.select().from(provinces).orderBy(provinces.name),
      db.select({ d: districts, p: provinces }).from(districts).innerJoin(provinces, eq(districts.provinceId, provinces.id)).orderBy(districts.name),
      db.select({ n: neighborhoods, d: districts }).from(neighborhoods).innerJoin(districts, eq(neighborhoods.districtId, districts.id)).orderBy(neighborhoods.name),
      db.select().from(virtualBrands).orderBy(virtualBrands.name),
      db.select({ b: businessBranches, biz: physicalBusinesses }).from(businessBranches).innerJoin(physicalBusinesses, eq(businessBranches.businessId, physicalBusinesses.id)).orderBy(businessBranches.name),
      db.select({ a: supplierAgreements, brand: virtualBrands, branch: businessBranches }).from(supplierAgreements).innerJoin(virtualBrands, eq(supplierAgreements.brandId, virtualBrands.id)).innerJoin(businessBranches, eq(supplierAgreements.branchId, businessBranches.id)).orderBy(desc(supplierAgreements.createdAt)),
      db.select({ c: districtCompetitions, d: districts }).from(districtCompetitions).innerJoin(districts, eq(districtCompetitions.districtId, districts.id)).orderBy(desc(districtCompetitions.createdAt)),
      db.select().from(scoringRules).orderBy(scoringRules.id),
      db.select({ o: orders, brand: virtualBrands }).from(orders).innerJoin(virtualBrands, eq(orders.brandId, virtualBrands.id)).orderBy(desc(orders.createdAt)).limit(15),
      db.select({ c: couriers, d: districts }).from(couriers).leftJoin(districts, eq(couriers.districtId, districts.id)).orderBy(desc(couriers.completedDeliveries)),
      db.select().from(tasks).orderBy(desc(tasks.createdAt)).limit(10),
    ]);

  return (
    <div className="mx-auto max-w-7xl px-4 pb-4 pt-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.18em] text-flame">
            <ShieldCheck className="h-4 w-4" /> Admin paneli
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight">Operasyon yönetimi</h1>
        </div>
        <span className="rounded-full bg-ink px-4 py-2 text-xs font-extrabold text-white">{user.name}</span>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        {/* Bölgeler */}
        <section className="rounded-3xl border border-line bg-white p-6 shadow-card">
          <h2 className="flex items-center gap-2 text-base font-extrabold"><MapPin className="h-5 w-5 text-flame" /> İl / İlçe / Mahalle</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <form action={addProvince} className="space-y-2">
              <input name="name" className={inputClass} placeholder="İl adı" required />
              <input name="plateCode" className={inputClass} placeholder="Plaka kodu" type="number" required />
              <button className={btnClass}><Plus className="h-3 w-3" /> İl ekle</button>
            </form>
            <form action={addDistrict} className="space-y-2">
              <input name="name" className={inputClass} placeholder="İlçe adı" required />
              <select name="provinceId" className={inputClass} required>
                <option value="">İl seç</option>
                {provinceRows.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              <button className={btnClass}><Plus className="h-3 w-3" /> İlçe ekle</button>
            </form>
            <form action={addNeighborhood} className="space-y-2">
              <input name="name" className={inputClass} placeholder="Mahalle adı" required />
              <select name="districtId" className={inputClass} required>
                <option value="">İlçe seç</option>
                {districtRows.map(({ d, p }) => <option key={d.id} value={d.id}>{p.name} / {d.name}</option>)}
              </select>
              <button className={btnClass}><Plus className="h-3 w-3" /> Mahalle ekle</button>
            </form>
          </div>
          <div className="mt-4 grid gap-2 text-xs sm:grid-cols-3">
            <div className="rounded-2xl bg-paper p-3">
              <p className="font-extrabold">{provinceRows.length} il</p>
              <p className="mt-1 text-ink-soft">{provinceRows.map((p) => p.name).join(", ")}</p>
            </div>
            <div className="rounded-2xl bg-paper p-3">
              <p className="font-extrabold">{districtRows.length} ilçe</p>
              <p className="mt-1 text-ink-soft">{districtRows.map(({ d }) => d.name).join(", ")}</p>
            </div>
            <div className="rounded-2xl bg-paper p-3">
              <p className="font-extrabold">{neighborhoodRows.length} mahalle</p>
              <p className="mt-1 text-ink-soft">{neighborhoodRows.slice(0, 8).map(({ n }) => n.name).join(", ")}…</p>
            </div>
          </div>
        </section>

        {/* Sanal markalar */}
        <section className="rounded-3xl border border-line bg-white p-6 shadow-card">
          <h2 className="flex items-center gap-2 text-base font-extrabold"><Store className="h-5 w-5 text-flame" /> Sanal markalar</h2>
          <div className="mt-4 space-y-2">
            {brandRows.map((b) => (
              <form key={b.id} action={toggleBrandActive} className="flex items-center gap-3 rounded-2xl bg-paper p-3">
                <input type="hidden" name="id" value={b.id} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-extrabold">{b.name}</p>
                  <p className="text-xs text-ink-soft">{b.category} · {b.reviewCount} değerlendirme</p>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold ${b.isActive ? "bg-leaf-soft text-leaf" : "bg-red-100 text-red-600"}`}>
                  {b.isActive ? "Aktif" : "Pasif"}
                </span>
                <button className={btnClass}>{b.isActive ? "Pasif yap" : "Aktif yap"}</button>
              </form>
            ))}
          </div>
        </section>

        {/* Fiziksel şubeler */}
        <section className="rounded-3xl border border-line bg-white p-6 shadow-card">
          <h2 className="flex items-center gap-2 text-base font-extrabold"><Building2 className="h-5 w-5 text-flame" /> Fiziksel işletme ve şubeler</h2>
          <div className="mt-4 space-y-2">
            {branchRows.map(({ b, biz }) => (
              <div key={b.id} className="flex items-center gap-3 rounded-2xl bg-paper p-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-extrabold">{b.name}</p>
                  <p className="text-xs text-ink-soft">{biz.name} · Hazırlık {b.prepTimeMinutes} dk · Teslimat {formatPrice(b.deliveryFee)}</p>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold ${b.isOpen && b.acceptsOrders ? "bg-leaf-soft text-leaf" : "bg-red-100 text-red-600"}`}>
                  {b.isOpen && b.acceptsOrders ? "Siparişe açık" : "Kapalı"}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Tedarik anlaşmaları */}
        <section className="rounded-3xl border border-line bg-white p-6 shadow-card">
          <h2 className="flex items-center gap-2 text-base font-extrabold"><Handshake className="h-5 w-5 text-flame" /> Tedarik anlaşmaları</h2>
          <div className="mt-4 space-y-2">
            {agreementRows.map(({ a, brand, branch }) => (
              <form key={a.id} action={setAgreementStatus} className="flex flex-wrap items-center gap-2 rounded-2xl bg-paper p-3">
                <input type="hidden" name="id" value={a.id} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-extrabold">{brand.name} ↔ {branch.name}</p>
                  <p className="text-xs text-ink-soft">Hazırlık {a.prepTimeMinutes} dk · Yarıçap {a.deliveryRadiusKm} km · Öncelik {a.priority}</p>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold ${a.status === "active" ? "bg-leaf-soft text-leaf" : a.status === "pending" ? "bg-amber-100 text-amber-700" : "bg-red-100 text-red-600"}`}>
                  {a.status === "active" ? "Aktif" : a.status === "pending" ? "Onay bekliyor" : a.status}
                </span>
                {a.status === "pending" && (
                  <>
                    <button name="status" value="active" className="flex items-center gap-1 rounded-full bg-leaf px-3 py-1.5 text-[11px] font-extrabold text-white"><Check className="h-3 w-3" /> Onayla</button>
                    <button name="status" value="rejected" className="flex items-center gap-1 rounded-full bg-red-100 px-3 py-1.5 text-[11px] font-extrabold text-red-600"><X className="h-3 w-3" /> Reddet</button>
                  </>
                )}
              </form>
            ))}
          </div>
          <p className="mt-3 text-xs text-ink-soft">Onaylanmamış anlaşma aktif tedarikçi olarak gösterilmez.</p>
        </section>

        {/* Yarışmalar */}
        <section className="rounded-3xl border border-line bg-white p-6 shadow-card">
          <h2 className="flex items-center gap-2 text-base font-extrabold"><Trophy className="h-5 w-5 text-flame" /> İlçe yarışmaları</h2>
          <form action={createCompetition} className="mt-4 grid gap-2 sm:grid-cols-2">
            <input name="title" className={inputClass} placeholder="Yarışma adı" required />
            <select name="districtId" className={inputClass} required>
              <option value="">İlçe seç</option>
              {districtRows.map(({ d, p }) => <option key={d.id} value={d.id}>{p.name} / {d.name}</option>)}
            </select>
            <select name="type" className={inputClass}>
              <option value="weekly">Haftalık</option>
              <option value="monthly">Aylık</option>
              <option value="sponsored">Sponsorlu</option>
            </select>
            <input name="prize" className={inputClass} placeholder="Ödül" />
            <button className={btnClass}><Plus className="h-3 w-3" /> Yarışma oluştur</button>
          </form>
          <div className="mt-4 space-y-2">
            {competitionRows.map(({ c, d }) => (
              <div key={c.id} className="flex items-center gap-3 rounded-2xl bg-paper p-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-extrabold">{c.title}</p>
                  <p className="text-xs text-ink-soft">{d.name} · {c.type === "weekly" ? "Haftalık" : c.type === "monthly" ? "Aylık" : "Sponsorlu"}</p>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold ${c.isActive ? "bg-leaf-soft text-leaf" : "bg-cream text-ink-soft"}`}>
                  {c.isActive ? "Aktif" : "Pasif"}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Görevler */}
        <section className="rounded-3xl border border-line bg-white p-6 shadow-card">
          <h2 className="flex items-center gap-2 text-base font-extrabold"><ListChecks className="h-5 w-5 text-flame" /> Görev ve ödül yönetimi</h2>
          <form action={createTask} className="mt-4 grid gap-2 sm:grid-cols-2">
            <input name="title" className={inputClass} placeholder="Görev başlığı" required />
            <input name="description" className={inputClass} placeholder="Açıklama" />
            <select name="type" className={inputClass}>
              <option value="daily">Günlük</option>
              <option value="regional">Bölgesel</option>
              <option value="sponsor">Sponsor</option>
              <option value="discovery">Keşif</option>
            </select>
            <input name="rewardPoints" className={inputClass} placeholder="Puan" type="number" defaultValue={25} />
            <select name="districtId" className={inputClass}>
              <option value="">Genel (tüm ilçeler)</option>
              {districtRows.map(({ d, p }) => <option key={d.id} value={d.id}>{p.name} / {d.name}</option>)}
            </select>
            <button className={btnClass}><Plus className="h-3 w-3" /> Görev oluştur</button>
          </form>
          <div className="mt-4 space-y-2">
            {taskRows.map((t) => (
              <div key={t.id} className="flex items-center gap-3 rounded-2xl bg-paper p-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-extrabold">{t.title}</p>
                  <p className="text-xs text-ink-soft">{t.type} · +{t.rewardPoints} puan</p>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold ${t.isActive ? "bg-leaf-soft text-leaf" : "bg-cream text-ink-soft"}`}>
                  {t.isActive ? "Aktif" : "Pasif"}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Puanlama kuralları */}
        <section className="rounded-3xl border border-line bg-white p-6 shadow-card">
          <h2 className="flex items-center gap-2 text-base font-extrabold"><Scale className="h-5 w-5 text-flame" /> Puanlama kuralları</h2>
          <div className="mt-4 space-y-2">
            {ruleRows.map((r) => (
              <form key={r.id} action={updateScoringRule} className="flex items-center gap-3 rounded-2xl bg-paper p-3">
                <input type="hidden" name="id" value={r.id} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-extrabold">{r.label}</p>
                  <p className="text-xs text-ink-soft">{r.key}</p>
                </div>
                <input name="points" type="number" defaultValue={r.points} className="w-20 rounded-xl border border-line bg-white px-2.5 py-1.5 text-center text-sm font-extrabold outline-none focus:border-flame" />
                <button className={btnClass}>Kaydet</button>
              </form>
            ))}
          </div>
        </section>

        {/* Siparişler */}
        <section className="rounded-3xl border border-line bg-white p-6 shadow-card">
          <h2 className="flex items-center gap-2 text-base font-extrabold"><PackageSearch className="h-5 w-5 text-flame" /> Gerçek zamanlı operasyon</h2>
          <div className="mt-4 space-y-2">
            {orderRows.map(({ o, brand }) => (
              <form key={o.id} action={setOrderStatus} className="flex flex-wrap items-center gap-2 rounded-2xl bg-paper p-3">
                <input type="hidden" name="id" value={o.id} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-extrabold">#{o.orderNo} · {brand.name}</p>
                  <p className="text-xs text-ink-soft">{formatPrice(o.total)} · {o.deliveryType === "pickup" ? "Gel-Al" : "Teslimat"}</p>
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
                <button className={btnClass}>Güncelle</button>
              </form>
            ))}
            {orderRows.length === 0 && <p className="text-sm text-ink-soft">Henüz sipariş yok.</p>}
          </div>
        </section>

        {/* Kuryeler */}
        <section className="rounded-3xl border border-line bg-white p-6 shadow-card lg:col-span-2">
          <h2 className="flex items-center gap-2 text-base font-extrabold"><Bike className="h-5 w-5 text-flame" /> Kurye entegrasyonları</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {courierRows.map(({ c, d }) => (
              <div key={c.id} className="rounded-2xl bg-paper p-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-extrabold">{c.name}</p>
                  <span className="rounded-full bg-cream px-2.5 py-1 text-[10px] font-extrabold text-ink-soft">
                    {c.type === "network" ? "DampingVar ağı" : c.type === "own" ? "İşletme kuryesi" : "Üçüncü taraf"}
                  </span>
                </div>
                <p className="mt-1 text-xs text-ink-soft">
                  {d?.name ?? "Genel"} · {c.completedDeliveries} teslimat · %{c.onTimeRate} zamanında · {c.rating} puan
                </p>
                <span className={`mt-2 inline-block rounded-full px-2.5 py-1 text-[10px] font-extrabold ${c.status === "available" ? "bg-leaf-soft text-leaf" : "bg-amber-100 text-amber-700"}`}>
                  {c.status === "available" ? "Müsait" : c.status === "busy" ? "Meşgul" : "Çevrimdışı"}
                </span>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs text-ink-soft">
            Yalnızca gerçekten entegre edilmiş kurye hizmetleri aktif olarak gösterilir. Kurye yarışması güvenli ve kaliteli teslimatı ödüllendirir.
          </p>
        </section>
      </div>
    </div>
  );
}
