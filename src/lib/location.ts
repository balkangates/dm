import { cookies } from "next/headers";
import { db } from "@/db";
import { provinces, districts, neighborhoods } from "@/db/schema";
import { eq } from "drizzle-orm";

export const LOCATION_COOKIE = "dampingvar_location";

export interface SelectedLocation {
  provinceId: number | null;
  districtId: number | null;
  neighborhoodId: number | null;
  provinceName: string | null;
  districtName: string | null;
  neighborhoodName: string | null;
  lat: number | null;
  lng: number | null;
}

export async function getSelectedLocation(): Promise<SelectedLocation> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(LOCATION_COOKIE)?.value;
  if (!raw) {
    return {
      provinceId: null, districtId: null, neighborhoodId: null,
      provinceName: null, districtName: null, neighborhoodName: null,
      lat: null, lng: null,
    };
  }
  try {
    const parsed = JSON.parse(decodeURIComponent(raw));
    const neighborhoodId = parsed.neighborhoodId ?? null;
    const districtId = parsed.districtId ?? null;
    const provinceId = parsed.provinceId ?? null;

    let provinceName: string | null = null;
    let districtName: string | null = null;
    let neighborhoodName: string | null = null;
    let lat: number | null = parsed.lat ?? null;
    let lng: number | null = parsed.lng ?? null;

    if (neighborhoodId) {
      const rows = await db
        .select({ n: neighborhoods, d: districts, p: provinces })
        .from(neighborhoods, )
        .innerJoin(districts, eq(neighborhoods.districtId, districts.id))
        .innerJoin(provinces, eq(districts.provinceId, provinces.id))
        .where(eq(neighborhoods.id, neighborhoodId))
        .limit(1);
      if (rows.length) {
        neighborhoodName = rows[0].n.name;
        districtName = rows[0].d.name;
        provinceName = rows[0].p.name;
        lat = rows[0].n.lat ?? lat;
        lng = rows[0].n.lng ?? lng;
      }
    } else if (districtId) {
      const rows = await db
        .select({ d: districts, p: provinces })
        .from(districts)
        .innerJoin(provinces, eq(districts.provinceId, provinces.id))
        .where(eq(districts.id, districtId))
        .limit(1);
      if (rows.length) {
        districtName = rows[0].d.name;
        provinceName = rows[0].p.name;
      }
    } else if (provinceId) {
      const rows = await db.select().from(provinces).where(eq(provinces.id, provinceId)).limit(1);
      if (rows.length) provinceName = rows[0].name;
    }

    return { provinceId, districtId, neighborhoodId, provinceName, districtName, neighborhoodName, lat, lng };
  } catch {
    return {
      provinceId: null, districtId: null, neighborhoodId: null,
      provinceName: null, districtName: null, neighborhoodName: null,
      lat: null, lng: null,
    };
  }
}

/** Haversine mesafe (km) */
export function distanceKm(lat1: number | null, lng1: number | null, lat2: number | null, lng2: number | null): number | null {
  if (lat1 == null || lng1 == null || lat2 == null || lng2 == null) return null;
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

export function formatDistance(km: number | null): string {
  if (km == null) return "Mesafe bilinmiyor";
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(1).replace(".", ",")} km`;
}

/** Tahmini teslimat süresi: hazırlık + yol (25 km/s şehir içi varsayımı) */
export function estimateEtaMinutes(prepMinutes: number, km: number | null): number | null {
  if (km == null) return null;
  return Math.round(prepMinutes + (km / 25) * 60);
}

export function formatPrice(value: string | number): string {
  const n = typeof value === "string" ? parseFloat(value) : value;
  return n.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " ₺";
}
