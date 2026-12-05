"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/db";
import {
  provinces, districts, neighborhoods, virtualBrands, supplierAgreements,
  districtCompetitions, tasks, scoringRules, orders,
} from "@/db/schema";
import { eq } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";

async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") throw new Error("Admin yetkisi gerekli");
  return user;
}

export async function addProvince(formData: FormData) {
  await requireAdmin();
  const name = String(formData.get("name") ?? "").trim();
  const plateCode = Number(formData.get("plateCode"));
  if (!name || !plateCode) return;
  await db.insert(provinces).values({ name, plateCode }).onConflictDoNothing();
  revalidatePath("/admin");
}

export async function addDistrict(formData: FormData) {
  await requireAdmin();
  const name = String(formData.get("name") ?? "").trim();
  const provinceId = Number(formData.get("provinceId"));
  if (!name || !provinceId) return;
  await db.insert(districts).values({ provinceId, name }).onConflictDoNothing();
  revalidatePath("/admin");
}

export async function addNeighborhood(formData: FormData) {
  await requireAdmin();
  const name = String(formData.get("name") ?? "").trim();
  const districtId = Number(formData.get("districtId"));
  if (!name || !districtId) return;
  await db.insert(neighborhoods).values({ districtId, name }).onConflictDoNothing();
  revalidatePath("/admin");
}

export async function toggleBrandActive(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id"));
  const rows = await db.select().from(virtualBrands).where(eq(virtualBrands.id, id)).limit(1);
  if (!rows.length) return;
  await db.update(virtualBrands).set({ isActive: !rows[0].isActive }).where(eq(virtualBrands.id, id));
  revalidatePath("/admin");
}

export async function setAgreementStatus(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id"));
  const status = String(formData.get("status") ?? "pending");
  await db.update(supplierAgreements).set({ status }).where(eq(supplierAgreements.id, id));
  revalidatePath("/admin");
}

export async function createCompetition(formData: FormData) {
  await requireAdmin();
  const districtId = Number(formData.get("districtId"));
  const title = String(formData.get("title") ?? "").trim();
  const type = String(formData.get("type") ?? "weekly");
  const prize = String(formData.get("prize") ?? "").trim();
  if (!districtId || !title) return;
  await db.insert(districtCompetitions).values({
    districtId,
    title,
    type,
    prize,
    endsAt: new Date(Date.now() + 7 * 24 * 3600 * 1000),
    isActive: true,
  });
  revalidatePath("/admin");
}

export async function createTask(formData: FormData) {
  await requireAdmin();
  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const type = String(formData.get("type") ?? "daily");
  const rewardPoints = Number(formData.get("rewardPoints") ?? 25);
  const districtId = formData.get("districtId") ? Number(formData.get("districtId")) : null;
  if (!title) return;
  await db.insert(tasks).values({
    title,
    description,
    type,
    rewardPoints,
    districtId,
    isActive: true,
    expiresAt: new Date(Date.now() + 7 * 24 * 3600 * 1000),
  });
  revalidatePath("/admin");
}

export async function updateScoringRule(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id"));
  const points = Number(formData.get("points"));
  if (!id || Number.isNaN(points)) return;
  await db.update(scoringRules).set({ points }).where(eq(scoringRules.id, id));
  revalidatePath("/admin");
}

export async function setOrderStatus(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id"));
  const status = String(formData.get("status") ?? "");
  if (!id || !status) return;
  await db.update(orders).set({ status }).where(eq(orders.id, id));
  revalidatePath("/admin");
}
