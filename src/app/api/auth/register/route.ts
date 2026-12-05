import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { users, scoreEvents } from "@/db/schema";
import { eq } from "drizzle-orm";
import { hashPassword, createSession } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const { name, email, password, phone, districtId } = await req.json();
  if (!name || !email || !password) {
    return NextResponse.json({ error: "Ad, e-posta ve şifre gerekli" }, { status: 400 });
  }
  if (password.length < 6) {
    return NextResponse.json({ error: "Şifre en az 6 karakter olmalı" }, { status: 400 });
  }
  const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, email.toLowerCase())).limit(1);
  if (existing.length) {
    return NextResponse.json({ error: "Bu e-posta zaten kayıtlı" }, { status: 409 });
  }
  const [user] = await db
    .insert(users)
    .values({
      name,
      email: email.toLowerCase(),
      passwordHash: hashPassword(password),
      phone: phone ?? null,
      districtId: districtId ? Number(districtId) : null,
      role: "customer",
    })
    .returning();

  // Doğrulanmış yeni üye → ilçe puanı olayı (sahte üyelik kontrolü: tekil e-posta)
  if (user.districtId) {
    await db.insert(scoreEvents).values({
      districtId: user.districtId,
      userId: user.id,
      source: "new_member",
      points: 10,
    });
  }

  await createSession(user.id);
  return NextResponse.json({ ok: true });
}
