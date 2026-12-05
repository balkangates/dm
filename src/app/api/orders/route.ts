import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/db";
import {
  orders,
  orderItems,
  products,
  supplierAgreements,
  businessBranches,
  addresses,
  couriers,
  courierAssignments,
  campaigns,
  users,
} from "@/db/schema";
import { eq, and, desc } from "drizzle-orm";
import { getSessionUser, SESSION_COOKIE } from "@/lib/auth";
import { distanceKm } from "@/lib/location";

interface OrderItemInput {
  productId: number;
  quantity: number;
}

export async function GET() {
  const cookieStore = await cookies();
  const user = await getSessionUser(cookieStore.get(SESSION_COOKIE)?.value);
  if (!user) return NextResponse.json({ error: "Giriş gerekli" }, { status: 401 });

  const rows = await db
    .select()
    .from(orders)
    .where(eq(orders.userId, user.id))
    .orderBy(desc(orders.createdAt))
    .limit(30);
  return NextResponse.json({ orders: rows });
}

export async function POST(req: NextRequest) {
  const cookieStore = await cookies();
  const user = await getSessionUser(cookieStore.get(SESSION_COOKIE)?.value);
  if (!user) return NextResponse.json({ error: "Giriş gerekli" }, { status: 401 });

  const body = await req.json();
  const { brandId, items, addressId, deliveryType, courierType, note, campaignId } = body as {
    brandId: number;
    items: OrderItemInput[];
    addressId: number | null;
    deliveryType: "delivery" | "pickup";
    courierType: string;
    note?: string;
    campaignId?: number | null;
  };

  if (!brandId || !items?.length) {
    return NextResponse.json({ error: "Sepet boş veya marka seçilmedi" }, { status: 400 });
  }

  // Adres ve konum
  let address = null;
  if (addressId) {
    const rows = await db
      .select()
      .from(addresses)
      .where(and(eq(addresses.id, addressId), eq(addresses.userId, user.id)))
      .limit(1);
    address = rows[0] ?? null;
    if (!address) return NextResponse.json({ error: "Adres bulunamadı" }, { status: 404 });
  }

  const targetNeighborhoodId = address?.neighborhoodId ?? user.neighborhoodId;
  const targetLat = address?.lat ?? null;
  const targetLng = address?.lng ?? null;

  // Ürünleri doğrula (stok + fiyat backend'den)
  const productRows = await db.select().from(products).where(eq(products.brandId, brandId));
  const productMap = new Map(productRows.map((p) => [p.id, p]));
  let subtotal = 0;
  for (const item of items) {
    const p = productMap.get(item.productId);
    if (!p || !p.isAvailable) {
      return NextResponse.json({ error: `"${p?.name ?? "Ürün"}" şu an mevcut değil` }, { status: 400 });
    }
    if (p.stock < item.quantity) {
      return NextResponse.json({ error: `"${p.name}" için yeterli stok yok` }, { status: 400 });
    }
    subtotal += parseFloat(p.price) * item.quantity;
  }

  // --- Tedarikçi yönlendirme ---
  // Öncelik: adrese hizmet verebilme → sipariş kabulü → mesafe → anlaşma önceliği
  const agreements = await db
    .select({ agreement: supplierAgreements, branch: businessBranches })
    .from(supplierAgreements)
    .innerJoin(businessBranches, eq(supplierAgreements.branchId, businessBranches.id))
    .where(and(eq(supplierAgreements.brandId, brandId), eq(supplierAgreements.status, "active")));

  if (!agreements.length) {
    return NextResponse.json({ error: "Bu marka için aktif tedarikçi bulunamadı" }, { status: 400 });
  }

  const candidates = agreements
    .filter((a) => a.branch.acceptsOrders && a.branch.isOpen)
    .map((a) => {
      const serves = a.branch.serviceNeighborhoodIds ?? [];
      const servesAddress =
        deliveryType === "pickup" || targetNeighborhoodId == null
          ? true
          : serves.includes(targetNeighborhoodId);
      const km = distanceKm(targetLat, targetLng, a.branch.lat, a.branch.lng);
      return { ...a, servesAddress, km };
    })
    .filter((c) => c.servesAddress)
    .sort((x, y) => {
      const dx = x.km ?? Number.MAX_SAFE_INTEGER;
      const dy = y.km ?? Number.MAX_SAFE_INTEGER;
      if (dx !== dy) return dx - dy;
      return x.agreement.priority - y.agreement.priority;
    });

  if (!candidates.length) {
    return NextResponse.json(
      { error: "Seçili adrese hizmet verebilen şube bulunamadı. Farklı bir adres veya gel-al deneyin." },
      { status: 400 },
    );
  }

  const chosen = candidates[0];
  const branch = chosen.branch;

  if (subtotal < parseFloat(branch.minOrder)) {
    return NextResponse.json(
      { error: `Minimum sipariş tutarı ${branch.minOrder} ₺` },
      { status: 400 },
    );
  }

  // Kampanya indirimi (backend doğrulaması)
  let discount = 0;
  let deliveryFee = deliveryType === "pickup" ? 0 : parseFloat(branch.deliveryFee);
  if (campaignId) {
    const rows = await db
      .select()
      .from(campaigns)
      .where(and(eq(campaigns.id, campaignId), eq(campaigns.brandId, brandId), eq(campaigns.isActive, true)))
      .limit(1);
    const campaign = rows[0];
    if (campaign) {
      if (campaign.discountType === "percent") {
        discount = (subtotal * parseFloat(campaign.discountValue)) / 100;
      } else if (campaign.discountType === "fixed") {
        discount = Math.min(parseFloat(campaign.discountValue), subtotal);
      } else if (campaign.discountType === "free_delivery") {
        deliveryFee = 0;
      }
    }
  }

  const total = Math.max(0, subtotal - discount) + deliveryFee;
  const orderNo = `DV-${Date.now().toString(36).toUpperCase()}`;

  const [order] = await db
    .insert(orders)
    .values({
      orderNo,
      userId: user.id,
      brandId,
      branchId: branch.id,
      addressId: address?.id ?? null,
      districtId: address?.districtId ?? user.districtId,
      status: "received",
      deliveryType,
      courierType: deliveryType === "pickup" ? "pickup" : courierType || "network",
      subtotal: subtotal.toFixed(2),
      deliveryFee: deliveryFee.toFixed(2),
      discount: discount.toFixed(2),
      total: total.toFixed(2),
      note: note ?? "",
    })
    .returning();

  for (const item of items) {
    const p = productMap.get(item.productId)!;
    await db.insert(orderItems).values({
      orderId: order.id,
      productId: p.id,
      productName: p.name,
      unitPrice: p.price,
      quantity: item.quantity,
    });
    await db
      .update(products)
      .set({ stock: p.stock - item.quantity })
      .where(eq(products.id, p.id));
  }

  // Kurye ata (teslimat ise) — aynı ilçede müsait kurye
  if (deliveryType === "delivery") {
    const districtId = address?.districtId ?? user.districtId;
    const courierRows = await db
      .select()
      .from(couriers)
      .where(and(eq(couriers.status, "available"), eq(couriers.districtId, districtId ?? -1)))
      .limit(1);
    const courier = courierRows[0];
    if (courier) {
      await db.insert(courierAssignments).values({ orderId: order.id, courierId: courier.id });
      await db.update(couriers).set({ status: "busy" }).where(eq(couriers.id, courier.id));
    }
  }

  // Kullanıcı oyun puanı (sipariş alındı — kesin puan teslimatta)
  await db
    .update(users)
    .set({ gamePoints: user.gamePoints + 5 })
    .where(eq(users.id, user.id));

  return NextResponse.json({ ok: true, orderId: order.id, orderNo, branchName: branch.name });
}
