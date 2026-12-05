import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/db";
import { provinces, districts, neighborhoods } from "@/db/schema";
import { eq } from "drizzle-orm";
import { LOCATION_COOKIE, distanceKm } from "@/lib/location";

export async function GET(req: NextRequest) {
  const level = req.nextUrl.searchParams.get("level");

  if (level === "provinces") {
    const rows = await db.select({ id: provinces.id, name: provinces.name }).from(provinces).orderBy(provinces.name);
    return NextResponse.json({ provinces: rows });
  }

  if (level === "districts") {
    const provinceId = Number(req.nextUrl.searchParams.get("provinceId"));
    if (!provinceId) return NextResponse.json({ districts: [] });
    const rows = await db
      .select({ id: districts.id, name: districts.name })
      .from(districts)
      .where(eq(districts.provinceId, provinceId))
      .orderBy(districts.name);
    return NextResponse.json({ districts: rows });
  }

  if (level === "neighborhoods") {
    const districtId = Number(req.nextUrl.searchParams.get("districtId"));
    if (!districtId) return NextResponse.json({ neighborhoods: [] });
    const rows = await db
      .select({ id: neighborhoods.id, name: neighborhoods.name })
      .from(neighborhoods)
      .where(eq(neighborhoods.districtId, districtId))
      .orderBy(neighborhoods.name);
    return NextResponse.json({ neighborhoods: rows });
  }

  if (level === "nearest") {
    const lat = Number(req.nextUrl.searchParams.get("lat"));
    const lng = Number(req.nextUrl.searchParams.get("lng"));
    if (Number.isNaN(lat) || Number.isNaN(lng)) return NextResponse.json({ neighborhood: null });
    const rows = await db
      .select({ n: neighborhoods, d: districts, p: provinces })
      .from(neighborhoods)
      .innerJoin(districts, eq(neighborhoods.districtId, districts.id))
      .innerJoin(provinces, eq(districts.provinceId, provinces.id));
    let best: (typeof rows)[number] | null = null;
    let bestKm = Number.MAX_SAFE_INTEGER;
    for (const r of rows) {
      const km = distanceKm(lat, lng, r.n.lat, r.n.lng);
      if (km != null && km < bestKm) {
        bestKm = km;
        best = r;
      }
    }
    if (!best) return NextResponse.json({ neighborhood: null });
    return NextResponse.json({
      neighborhood: { id: best.n.id, name: best.n.name },
      district: { id: best.d.id, name: best.d.name },
      province: { id: best.p.id, name: best.p.name },
      distanceKm: bestKm,
    });
  }

  return NextResponse.json({ error: "Geçersiz seviye" }, { status: 400 });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const payload = {
    provinceId: body.provinceId ?? null,
    districtId: body.districtId ?? null,
    neighborhoodId: body.neighborhoodId ?? null,
    lat: body.lat ?? null,
    lng: body.lng ?? null,
  };
  const cookieStore = await cookies();
  cookieStore.set(LOCATION_COOKIE, encodeURIComponent(JSON.stringify(payload)), {
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
    sameSite: "lax",
  });
  return NextResponse.json({ ok: true });
}
