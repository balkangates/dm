import Link from "next/link";
import {
  PackageSearch, Bike, MapPin, Store, Check, Clock, Phone, Building2, ShieldCheck,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/db";
import {
  orders, orderItems, virtualBrands, businessBranches, physicalBusinesses,
  addresses, courierAssignments, couriers, districts,
} from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import AdvanceOrderButton from "@/components/OrderTracker";
import { formatPrice } from "@/lib/location";

export const dynamic = "force-dynamic";

const FLOW = [
  { key: "received", label: "Sipariş alındı" },
  { key: "sent_to_supplier", label: "Tedarikçiye iletildi" },
  { key: "preparing", label: "Hazırlanıyor" },
  { key: "courier_assigned", label: "Kurye atanıyor" },
  { key: "courier_picked", label: "Kurye teslim aldı" },
  { key: "on_the_way", label: "Yolda" },
  { key: "delivered", label: "Teslim edildi" },
];

export default async function OrdersPage() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
        <PackageSearch className="h-16 w-16 text-line" />
        <h1 className="mt-5 text-2xl font-extrabold">Giriş gerekli</h1>
        <p className="mt-2 text-sm text-ink-soft">Siparişlerini görmek için giriş yapmalısın.</p>
        <Link href="/giris" className="mt-6 rounded-full bg-flame px-6 py-3 text-sm font-extrabold text-white transition hover:bg-flame-dark">
          Giriş yap
        </Link>
      </div>
    );
  }

  const userOrders = await db
    .select({
      order: orders,
      brand: virtualBrands,
      branch: businessBranches,
      business: physicalBusinesses,
      address: addresses,
      district: districts,
    })
    .from(orders)
    .innerJoin(virtualBrands, eq(orders.brandId, virtualBrands.id))
    .innerJoin(businessBranches, eq(orders.branchId, businessBranches.id))
    .innerJoin(physicalBusinesses, eq(businessBranches.businessId, physicalBusinesses.id))
    .leftJoin(addresses, eq(orders.addressId, addresses.id))
    .leftJoin(districts, eq(orders.districtId, districts.id))
    .where(eq(orders.userId, user.id))
    .orderBy(desc(orders.createdAt));

  // Kurye atamaları
  const orderIds = userOrders.map((o) => o.order.id);
  const assignments = orderIds.length
    ? await db
        .select({ assignment: courierAssignments, courier: couriers })
        .from(courierAssignments)
        .innerJoin(couriers, eq(courierAssignments.courierId, couriers.id))
    : [];
  const assignmentByOrder = new Map(assignments.map((a) => [a.assignment.orderId, a]));

  const itemsByOrder = new Map<number, { productName: string; quantity: number; unitPrice: string }[]>();
  for (const o of userOrders) {
    const items = await db.select().from(orderItems).where(eq(orderItems.orderId, o.order.id));
    itemsByOrder.set(o.order.id, items);
  }

  return (
    <div className="mx-auto max-w-5xl px-4 pb-4 pt-8 sm:px-6">
      <h1 className="flex items-center gap-2 text-3xl font-extrabold tracking-tight">
        <PackageSearch className="h-7 w-7 text-flame" /> Siparişlerim
      </h1>
      <p className="mt-2 text-sm text-ink-soft">
        Siparişin hangi fiziksel işletmeden hazırlandığı, kurye ataması ve teslimat durumu burada görünür.
      </p>

      <div className="mt-8 space-y-6">
        {userOrders.map(({ order, brand, branch, business, address, district }) => {
          const currentIdx = FLOW.findIndex((f) => f.key === order.status);
          const isDone = order.status === "delivered";
          const isCancelled = order.status === "cancelled";
          const nextStep = currentIdx >= 0 && currentIdx < FLOW.length - 1 ? FLOW[currentIdx + 1] : null;
          const assignment = assignmentByOrder.get(order.id);
          const items = itemsByOrder.get(order.id) ?? [];

          return (
            <article key={order.id} className="overflow-hidden rounded-3xl border border-line bg-white shadow-card">
              {/* Başlık */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-paper px-5 py-4">
                <div>
                  <p className="text-sm font-extrabold">#{order.orderNo} · {brand.name}</p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-xs text-ink-soft">
                    <Clock className="h-3.5 w-3.5" />
                    {new Date(order.createdAt).toLocaleString("tr-TR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}
                    {district && ` · ${district.name}`}
                  </p>
                </div>
                <span className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold ${isDone ? "bg-leaf text-white" : isCancelled ? "bg-red-100 text-red-600" : "bg-flame-soft text-flame-dark"}`}>
                  {isDone ? "Teslim edildi" : isCancelled ? "İptal edildi" : FLOW[currentIdx]?.label ?? order.status}
                </span>
              </div>

              <div className="p-5">
                {/* Durum akışı */}
                {!isCancelled && (
                  <div className="flex items-start">
                    {FLOW.map((step, i) => {
                      const done = i < currentIdx || isDone;
                      const active = i === currentIdx && !isDone;
                      return (
                        <div key={step.key} className="flex flex-1 flex-col items-center last:flex-none">
                          <div className="flex w-full items-center">
                            <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-extrabold transition ${done ? "bg-leaf text-white" : active ? "bg-flame text-white" : "bg-cream text-ink-soft"}`}>
                              {done ? <Check className="h-4 w-4" /> : i + 1}
                            </span>
                            {i < FLOW.length - 1 && (
                              <span className={`h-0.5 flex-1 ${i < currentIdx || isDone ? "bg-leaf" : "bg-line"}`} />
                            )}
                          </div>
                          <span className={`mt-2 hidden w-20 text-center text-[10px] font-bold leading-tight sm:block ${active ? "text-flame-dark" : "text-ink-soft"}`}>
                            {step.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="mt-6 grid gap-5 md:grid-cols-2">
                  {/* Tedarikçi + adres */}
                  <div className="space-y-3">
                    <div className="rounded-2xl bg-paper p-4">
                      <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-ink-soft">
                        <Building2 className="h-4 w-4 text-flame" /> Siparişi hazırlayan işletme
                      </p>
                      <p className="mt-2 text-sm font-extrabold">{branch.name}</p>
                      <p className="text-xs text-ink-soft">{business.name} · {branch.addressLine}</p>
                      {branch.phone && (
                        <p className="mt-1 flex items-center gap-1 text-xs font-semibold text-ink-soft">
                          <Phone className="h-3.5 w-3.5" /> {branch.phone}
                        </p>
                      )}
                    </div>
                    <div className="rounded-2xl bg-paper p-4">
                      <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-ink-soft">
                        <MapPin className="h-4 w-4 text-flame" /> {order.deliveryType === "pickup" ? "Alış noktası" : "Teslimat adresi"}
                      </p>
                      <p className="mt-2 text-sm font-semibold">{address ? address.addressLine : branch.addressLine}</p>
                      <p className="text-xs text-ink-soft">
                        {order.deliveryType === "pickup" ? "Gel-Al" : `Kurye: ${order.courierType === "network" ? "DampingVar ağı" : order.courierType === "own" ? "İşletme kuryesi" : "Anlaşmalı kurye"}`}
                      </p>
                    </div>
                  </div>

                  {/* Kurye + kalemler */}
                  <div className="space-y-3">
                    {assignment && (
                      <div className="rounded-2xl bg-paper p-4">
                        <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-ink-soft">
                          <Bike className="h-4 w-4 text-flame" /> Kurye
                        </p>
                        <p className="mt-2 text-sm font-extrabold">{assignment.courier.name}</p>
                        <p className="text-xs text-ink-soft">
                          {assignment.courier.completedDeliveries} teslimat · %{assignment.courier.onTimeRate} zamanında · {assignment.courier.rating} puan
                        </p>
                        <p className="mt-1 flex items-center gap-1 text-xs font-semibold text-ink-soft">
                          <ShieldCheck className="h-3.5 w-3.5 text-leaf" /> Teslimat doğrulaması: kod ile
                        </p>
                      </div>
                    )}
                    <div className="rounded-2xl bg-paper p-4">
                      <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-ink-soft">
                        <Store className="h-4 w-4 text-flame" /> Sipariş kalemleri
                      </p>
                      <ul className="mt-2 space-y-1.5 text-sm">
                        {items.map((it, idx) => (
                          <li key={idx} className="flex justify-between gap-2">
                            <span>{it.quantity} × {it.productName}</span>
                            <strong>{formatPrice(parseFloat(it.unitPrice) * it.quantity)}</strong>
                          </li>
                        ))}
                      </ul>
                      <div className="mt-2.5 border-t border-line pt-2.5 text-sm">
                        <div className="flex justify-between text-ink-soft"><span>Ara toplam</span><span>{formatPrice(order.subtotal)}</span></div>
                        <div className="flex justify-between text-ink-soft"><span>Teslimat</span><span>{formatPrice(order.deliveryFee)}</span></div>
                        {parseFloat(order.discount) > 0 && (
                          <div className="flex justify-between text-leaf"><span>Kampanya indirimi</span><span>-{formatPrice(order.discount)}</span></div>
                        )}
                        <div className="mt-1 flex justify-between text-base font-extrabold"><span>Toplam</span><span className="text-flame">{formatPrice(order.total)}</span></div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Demo simülasyon */}
                {nextStep && (
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-line bg-cream/60 p-4">
                    <p className="max-w-md text-xs leading-relaxed text-ink-soft">
                      <strong className="text-ink">Prototip simülasyonu:</strong> Gerçek entegrasyonda bu adım kurye ve
                      işletme sistemlerinden otomatik tetiklenir. Şimdilik durumu manuel ilerletebilirsin.
                    </p>
                    <AdvanceOrderButton orderId={order.id} nextLabel={`Sonraki adım: ${nextStep.label}`} />
                  </div>
                )}
                {isDone && (
                  <p className="mt-5 flex items-center gap-2 rounded-2xl bg-leaf-soft p-4 text-sm font-bold text-leaf">
                    <Check className="h-4 w-4" />
                    Teslimat tamamlandı — sipariş ilçene puan kazandırdı ve hakedişin onaylandı.
                  </p>
                )}
              </div>
            </article>
          );
        })}

        {userOrders.length === 0 && (
          <div className="rounded-3xl bg-cream p-10 text-center">
            <PackageSearch className="mx-auto h-12 w-12 text-line" />
            <p className="mt-3 text-sm font-semibold text-ink-soft">Henüz siparişin yok.</p>
            <Link href="/#yakinimdaki" className="mt-4 inline-block rounded-full bg-flame px-6 py-3 text-sm font-extrabold text-white transition hover:bg-flame-dark">
              Çarşıya git
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
