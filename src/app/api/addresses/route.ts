import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/db";
import { addresses, provinces, districts, neighborhoods } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { getSessionUser, SESSION_COOKIE } from "@/lib/auth";

export async function GET() {
  const cookieStore = await cookies();
  const user = await getSessionUser(cookieStore.get(SESSION_COOKIE)?.value);
  if (!user) return NextResponse.json({ error: "Giriş gerekli" }, { status: 401 });

  const rows = await db
    .select({ address: addresses, province: provinces, district: districts, neighborhood: neighborhoods })
    .from(addresses)
    .leftJoin(provinces, eq(addresses.provinceId, provinces.id))
    .leftJoin(districts, eq(addresses.districtId, districts.id))
    .leftJoin(neighborhoods, eq(addresses.neighborhoodId, neighborhoods.id))
    .where(eq(addresses.userId, user.id));
  return NextResponse.json({ addresses: rows });
}

export async function POST(req: NextRequest) {
  const cookieStore = await cookies();
  const user = await getSessionUser(cookieStore.get(SESSION_COOKIE)?.value);
  if (!user) return NextResponse.json({ error: "Giriş gerekli" }, { status: 401 });

  const body = await req.json();
  if (!body.title || !body.addressLine) {
    return NextResponse.json({ error: "Başlık ve adres gerekli" }, { status: 400 });
  }

  const [row] = await db
    .insert(addresses)
    .values({
      userId: user.id,
      title: body.title,
      provinceId: body.provinceId ? Number(body.provinceId) : null,
      districtId: body.districtId ? Number(body.districtId) : null,
      neighborhoodId: body.neighborhoodId ? Number(body.neighborhoodId) : null,
      addressLine: body.addressLine,
      lat: body.lat ?? null,
      lng: body.lng ?? null,
      isDefault: body.isDefault ?? false,
    })
    .returning();
  return NextResponse.json({ ok: true, address: row });
}
