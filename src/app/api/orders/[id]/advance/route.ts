import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/db";
import {
  orders,
  courierAssignments,
  couriers,
  users,
  scoreEvents,
  districtScores,
  districtCompetitions,
  earnings,
  scoringRules,
} from "@/db/schema";
import { eq, and, sql } from "drizzle-orm";
import { getSessionUser, SESSION_COOKIE } from "@/lib/auth";

const FLOW = [
  "received",
  "sent_to_supplier",
  "preparing",
  "courier_assigned",
  "courier_picked",
  "on_the_way",
  "delivered",
] as const;

export const STATUS_LABELS: Record<string, string> = {
  received: "Sipariş alındı",
  sent_to_supplier: "Tedarikçiye iletildi",
  preparing: "Hazırlanıyor",
  courier_assigned: "Kurye atanıyor",
  courier_picked: "Kurye teslim aldı",
  on_the_way: "Yolda",
  delivered: "Teslim edildi",
  cancelled: "İptal edildi",
};

/**
 * Sipariş durumunu bir adım ilerletir.
 * Prototipte kurye/operasyon simülasyonu olarak işaretlenmiştir;
 * gerçek entegrasyonda bu geçişler kurye ve işletme sistemlerinden tetiklenir.
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const cookieStore = await cookies();
  const user = await getSessionUser(cookieStore.get(SESSION_COOKIE)?.value);
  if (!user) return NextResponse.json({ error: "Giriş gerekli" }, { status: 401 });

  const { id } = await params;
  const orderId = Number(id);
  const rows = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);
  const order = rows[0];
  if (!order) return NextResponse.json({ error: "Sipariş bulunamadı" }, { status: 404 });
  if (order.userId !== user.id && user.role !== "admin") {
    return NextResponse.json({ error: "Bu siparişe erişemezsiniz" }, { status: 403 });
  }

  const currentIdx = FLOW.indexOf(order.status as (typeof FLOW)[number]);
  if (currentIdx === -1 || currentIdx === FLOW.length - 1) {
    return NextResponse.json({ error: "Sipariş zaten tamamlanmış" }, { status: 400 });
  }
  const nextStatus = FLOW[currentIdx + 1];

  await db.update(orders).set({ status: nextStatus }).where(eq(orders.id, orderId));

  // Kurye atama kaydı
  if (nextStatus === "courier_assigned") {
    const assignments = await db
      .select()
      .from(courierAssignments)
      .where(eq(courierAssignments.orderId, orderId))
      .limit(1);
    if (assignments.length) {
      await db
        .update(courierAssignments)
        .set({ status: "assigned" })
        .where(eq(courierAssignments.id, assignments[0].id));
    }
  }
  if (nextStatus === "courier_picked") {
    await db
      .update(courierAssignments)
      .set({ status: "picked", pickedAt: new Date() })
      .where(eq(courierAssignments.orderId, orderId));
  }
  if (nextStatus === "on_the_way") {
    await db
      .update(courierAssignments)
      .set({ status: "on_the_way" })
      .where(eq(courierAssignments.orderId, orderId));
  }

  if (nextStatus === "delivered") {
    await db
      .update(orders)
      .set({ deliveredAt: new Date() })
      .where(eq(orders.id, orderId));
    await db
      .update(courierAssignments)
      .set({ status: "delivered", deliveredAt: new Date() })
      .where(eq(courierAssignments.orderId, orderId));

    // Kurye istatistiği
    const assignments = await db
      .select()
      .from(courierAssignments)
      .where(eq(courierAssignments.orderId, orderId))
      .limit(1);
    if (assignments.length) {
      const courierRows = await db.select().from(couriers).where(eq(couriers.id, assignments[0].courierId)).limit(1);
      const courier = courierRows[0];
      if (courier) {
        await db
          .update(couriers)
          .set({
            status: "available",
            completedDeliveries: courier.completedDeliveries + 1,
          })
          .where(eq(couriers.id, courier.id));
      }
    }

    // --- Teslimat sonrası kesin puanlama (backend doğrulaması) ---
    const districtId = order.districtId;
    if (districtId) {
      // Puan kuralı
      const ruleRows = await db
        .select()
        .from(scoringRules)
        .where(eq(scoringRules.key, "order_delivered"))
        .limit(1);
      const points = ruleRows[0]?.points ?? 50;

      // Aynı siparişten ikinci kez puan yok (tekillik kontrolü)
      const existing = await db
        .select({ id: scoreEvents.id })
        .from(scoreEvents)
        .where(and(eq(scoreEvents.orderId, orderId), eq(scoreEvents.source, "order_delivered")))
        .limit(1);
      if (!existing.length) {
        await db.insert(scoreEvents).values({
          districtId,
          userId: order.userId,
          orderId: order.id,
          source: "order_delivered",
          points,
        });
        // Aktif yarışma skorunu güncelle
        const comps = await db
          .select()
          .from(districtCompetitions)
          .where(and(eq(districtCompetitions.districtId, districtId), eq(districtCompetitions.isActive, true)))
          .limit(1);
        if (comps.length) {
          await db
            .update(districtScores)
            .set({
              score: sql`${districtScores.score} + ${points}`,
              orderCount: sql`${districtScores.orderCount} + 1`,
              updatedAt: new Date(),
            })
            .where(
              and(
                eq(districtScores.districtId, districtId),
                eq(districtScores.competitionId, comps[0].id),
              ),
            );
        }
      }
    }

    // Kullanıcı puanı + hakediş (sipariş teslim edildikten sonra kesinleşir)
    const freshUser = await db.select().from(users).where(eq(users.id, order.userId)).limit(1);
    if (freshUser.length) {
      await db
        .update(users)
        .set({ gamePoints: freshUser[0].gamePoints + 45 })
        .where(eq(users.id, order.userId));
    }
    await db.insert(earnings).values({
      userId: order.userId,
      type: "order_cashback",
      amount: (parseFloat(order.total) * 0.02).toFixed(2),
      points: 45,
      status: "approved",
      description: `Sipariş #${order.orderNo} teslimat iadesi`,
    });
  }

  return NextResponse.json({ ok: true, status: nextStatus });
}
