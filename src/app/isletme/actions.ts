"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { products, orders } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";

async function requireBusiness() {
  const user = await getCurrentUser();
  if (!user || (user.role !== "business" && user.role !== "admin")) throw new Error("İşletme yetkisi gerekli");
  return user;
}

export async function toggleProductAvailability(formData: FormData) {
  await requireBusiness();
  const id = Number(formData.get("id"));
  const rows = await db.select().from(products).where(eq(products.id, id)).limit(1);
  if (!rows.length) return;
  await db.update(products).set({ isAvailable: !rows[0].isAvailable }).where(eq(products.id, id));
  revalidatePath("/isletme");
}

export async function setBranchOrderStatus(formData: FormData) {
  await requireBusiness();
  const id = Number(formData.get("id"));
  const status = String(formData.get("status") ?? "");
  if (!id || !status) return;
  await db.update(orders).set({ status }).where(eq(orders.id, id));
  revalidatePath("/isletme");
}
