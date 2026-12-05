/**
 * Çarşı mağaza girişi için SALT-OKUNUR veri (GET). Sipariş yazma yolu değişmez:
 * sipariş yine /api/orders → lib/order-submit.ts üzerinden gider.
 * Veri, işletme sayfasındaki (app/isletme/[slug]) ile aynı kaynaktan gelir.
 */
import { NextResponse } from "next/server";
import { currentUser } from "@/lib/session";
import { getBusinessBySlug, orderCapacityAvailable } from "@/lib/queries";
import { businessZone, isOpenNow, type Currency } from "@/lib/money";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const d = await getBusinessBySlug(slug);
  if (!d) return NextResponse.json({ ok: false, error: "Mağaza bulunamadı." }, { status: 404 });
  const [user, capacity] = await Promise.all([currentUser(), orderCapacityAvailable(d.biz.id)]);
  const b = d.biz;
  const tz = businessZone(b.country);
  return NextResponse.json({
    ok: true,
    slug: b.slug,
    currency: (b.currency ?? "TRY") as Currency,
    business: {
      id: b.id, name: b.name, district: b.district,
      modes: { gelAl: b.modeGelAl, rezerve: b.modeRezerve, paketServis: b.modePaketServis },
      acceptingOrders: b.acceptingOrders && capacity,
      kdvRate: b.kdvRate, deliveryRadiusKm: b.deliveryRadiusKm,
      openNow: isOpenNow(d.hours, new Date(), tz), timeZone: tz,
      hours: d.hours.map((h) => ({ dayOfWeek: h.dayOfWeek, opensAt: h.opensAt, closesAt: h.closesAt, closed: h.closed })),
    },
    products: d.products.map((p) => ({
      id: p.id, name: p.name, description: p.description, priceCents: p.priceCents,
      discountPriceCents: p.discountPriceCents, deliveryPriceCents: p.deliveryPriceCents,
      options: p.options, kdvRate: p.kdvRate, category: p.category, imageUrl: p.imageUrl,
    })),
    campaigns: d.campaigns.map((c) => ({
      title: c.title, discountPercent: c.discountPercent, discountAmountCents: c.discountAmountCents,
      minBasketCents: c.minBasketCents, startsAt: c.startsAt, endsAt: c.endsAt,
      serviceMode: c.serviceMode, serviceModes: c.serviceModes, paymentScope: c.paymentScope,
    })),
    user: user ? { name: user.name, phone: user.phone, address: user.address } : null,
  });
}
