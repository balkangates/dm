import { db } from "@/db";
import {
  virtualBrands,
  businessBranches,
  physicalBusinesses,
  supplierAgreements,
  districts,
  provinces,
  neighborhoods,
  districtScores,
  districtCompetitions,
  campaigns,
  products,
  games,
  tasks,
  couriers,
  orders,
  reviews,
  users,
} from "@/db/schema";
import { eq, desc, and, sql } from "drizzle-orm";
import { distanceKm, type SelectedLocation } from "./location";

export interface BranchOption {
  branchId: number;
  branchName: string;
  businessName: string;
  districtName: string | null;
  neighborhoodName: string | null;
  addressLine: string;
  phone: string | null;
  distanceKm: number | null;
  servesAddress: boolean;
  isOpen: boolean;
  acceptsOrders: boolean;
  prepTimeMinutes: number;
  deliveryFee: string;
  minOrder: string;
  etaMinutes: number | null;
  priority: number;
}

export interface BrandWithBranches {
  brand: typeof virtualBrands.$inferSelect;
  branches: BranchOption[];
  nearestBranch: BranchOption | null;
  campaign: typeof campaigns.$inferSelect | null;
}

/**
 * Markaları, aktif tedarik anlaşması olan fiziksel şubeleriyle birlikte getirir.
 * Sıralama: adrese hizmet verebilen → mesafe → öncelik.
 */
export async function getBrandsWithBranches(loc: SelectedLocation): Promise<BrandWithBranches[]> {
  const brands = await db
    .select()
    .from(virtualBrands)
    .where(eq(virtualBrands.isActive, true))
    .orderBy(virtualBrands.name);

  const agreements = await db
    .select({
      agreement: supplierAgreements,
      branch: businessBranches,
      business: physicalBusinesses,
      district: districts,
      neighborhood: (await import("@/db/schema")).neighborhoods,
    })
    .from(supplierAgreements)
    .innerJoin(businessBranches, eq(supplierAgreements.branchId, businessBranches.id))
    .innerJoin(physicalBusinesses, eq(businessBranches.businessId, physicalBusinesses.id))
    .leftJoin(districts, eq(businessBranches.districtId, districts.id))
    .leftJoin((await import("@/db/schema")).neighborhoods, eq(businessBranches.neighborhoodId, (await import("@/db/schema")).neighborhoods.id))
    .where(eq(supplierAgreements.status, "active"));

  const activeCampaigns = await db
    .select()
    .from(campaigns)
    .where(and(eq(campaigns.isActive, true)));

  const result: BrandWithBranches[] = brands.map((brand) => {
    const brandAgreements = agreements.filter((a) => a.agreement.brandId === brand.id);
    const branches: BranchOption[] = brandAgreements.map((a) => {
      const serves = a.branch.serviceNeighborhoodIds ?? [];
      const servesAddress = loc.neighborhoodId != null && serves.includes(loc.neighborhoodId);
      const km = distanceKm(loc.lat, loc.lng, a.branch.lat, a.branch.lng);
      const eta = km != null ? Math.round(a.agreement.prepTimeMinutes + (km / 25) * 60) : null;
      return {
        branchId: a.branch.id,
        branchName: a.branch.name,
        businessName: a.business.name,
        districtName: a.district?.name ?? null,
        neighborhoodName: a.neighborhood?.name ?? null,
        addressLine: a.branch.addressLine,
        phone: a.branch.phone,
        distanceKm: km,
        servesAddress,
        isOpen: a.branch.isOpen,
        acceptsOrders: a.branch.acceptsOrders,
        prepTimeMinutes: a.agreement.prepTimeMinutes,
        deliveryFee: a.branch.deliveryFee,
        minOrder: a.branch.minOrder,
        etaMinutes: eta,
        priority: a.agreement.priority,
      };
    });

    branches.sort((x, y) => {
      if (x.servesAddress !== y.servesAddress) return x.servesAddress ? -1 : 1;
      const dx = x.distanceKm ?? Number.MAX_SAFE_INTEGER;
      const dy = y.distanceKm ?? Number.MAX_SAFE_INTEGER;
      if (dx !== dy) return dx - dy;
      return x.priority - y.priority;
    });

    const campaign =
      activeCampaigns.find(
        (c) =>
          c.brandId === brand.id &&
          (c.districtId == null || loc.districtId == null || c.districtId === loc.districtId),
      ) ?? null;

    return { brand, branches, nearestBranch: branches[0] ?? null, campaign };
  });

  return result;
}

export interface LeaderboardRow {
  districtId: number;
  districtName: string;
  provinceName: string;
  score: number;
  orderCount: number;
  memberCount: number;
  taskCount: number;
  competitionTitle: string | null;
  endsAt: Date | null;
}

export async function getLeaderboard(): Promise<LeaderboardRow[]> {
  const rows = await db
    .select({
      districtId: districts.id,
      districtName: districts.name,
      provinceName: provinces.name,
      score: districtScores.score,
      orderCount: districtScores.orderCount,
      memberCount: districtScores.memberCount,
      taskCount: districtScores.taskCount,
      competitionTitle: districtCompetitions.title,
      endsAt: districtCompetitions.endsAt,
    })
    .from(districtScores)
    .innerJoin(districts, eq(districtScores.districtId, districts.id))
    .innerJoin(provinces, eq(districts.provinceId, provinces.id))
    .leftJoin(districtCompetitions, eq(districtScores.competitionId, districtCompetitions.id))
    .orderBy(desc(districtScores.score));

  return rows;
}

export async function getActiveGames() {
  return db.select().from(games).where(eq(games.isActive, true)).orderBy(games.name);
}

export async function getActiveTasks(districtId: number | null) {
  const rows = await db
    .select({ task: tasks, district: districts })
    .from(tasks)
    .leftJoin(districts, eq(tasks.districtId, districts.id))
    .where(eq(tasks.isActive, true))
    .orderBy(desc(tasks.createdAt));
  if (districtId == null) return rows;
  return rows.filter((r) => r.task.districtId == null || r.task.districtId === districtId);
}

export async function getActiveCampaigns(districtId: number | null) {
  const rows = await db
    .select({ campaign: campaigns, brand: virtualBrands, district: districts })
    .from(campaigns)
    .innerJoin(virtualBrands, eq(campaigns.brandId, virtualBrands.id))
    .leftJoin(districts, eq(campaigns.districtId, districts.id))
    .where(eq(campaigns.isActive, true))
    .orderBy(desc(campaigns.createdAt));
  if (districtId == null) return rows;
  return rows.filter((r) => r.campaign.districtId == null || r.campaign.districtId === districtId);
}

export async function getBrandBySlug(slug: string) {
  const rows = await db.select().from(virtualBrands).where(eq(virtualBrands.slug, slug)).limit(1);
  return rows[0] ?? null;
}

export async function getBrandProducts(brandId: number) {
  return db
    .select()
    .from(products)
    .where(and(eq(products.brandId, brandId), eq(products.isAvailable, true)))
    .orderBy(products.category, products.name);
}

export async function getBrandReviews(brandId: number) {
  return db
    .select({ review: reviews, userName: users.name })
    .from(reviews)
    .innerJoin(users, eq(reviews.userId, users.id))
    .where(eq(reviews.brandId, brandId))
    .orderBy(desc(reviews.createdAt))
    .limit(10);
}

export async function getCouriersByDistrict(districtId: number | null) {
  const rows = await db
    .select({ courier: couriers, district: districts })
    .from(couriers)
    .leftJoin(districts, eq(couriers.districtId, districts.id))
    .orderBy(desc(couriers.completedDeliveries));
  if (districtId == null) return rows;
  return rows.filter((r) => r.courier.districtId === districtId);
}

export async function getActiveOrderForUser(userId: number) {
  const rows = await db
    .select()
    .from(orders)
    .where(
      and(
        eq(orders.userId, userId),
        sql`${orders.status} NOT IN ('delivered', 'cancelled')`,
      ),
    )
    .orderBy(desc(orders.createdAt))
    .limit(1);
  return rows[0] ?? null;
}

export async function getStats() {
  const [brandCount] = await db.select({ c: sql<number>`count(*)::int` }).from(virtualBrands);
  const [branchCount] = await db.select({ c: sql<number>`count(*)::int` }).from(businessBranches);
  const [districtCount] = await db.select({ c: sql<number>`count(*)::int` }).from(districts);
  return {
    brands: brandCount?.c ?? 0,
    branches: branchCount?.c ?? 0,
    districts: districtCount?.c ?? 0,
  };
}
