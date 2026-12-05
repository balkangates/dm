import {
  pgTable,
  serial,
  varchar,
  text,
  integer,
  boolean,
  timestamp,
  numeric,
  doublePrecision,
  jsonb,
  date,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

// ---------------------------------------------------------------------------
// Konum hiyerarşisi: Ülke → İl → İlçe → Mahalle
// ---------------------------------------------------------------------------
export const provinces = pgTable("provinces", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 80 }).notNull().unique(),
  plateCode: integer("plate_code").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const districts = pgTable(
  "districts",
  {
    id: serial("id").primaryKey(),
    provinceId: integer("province_id")
      .notNull()
      .references(() => provinces.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 80 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("districts_province_name_idx").on(t.provinceId, t.name)],
);

export const neighborhoods = pgTable(
  "neighborhoods",
  {
    id: serial("id").primaryKey(),
    districtId: integer("district_id")
      .notNull()
      .references(() => districts.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 80 }).notNull(),
    lat: doublePrecision("lat"),
    lng: doublePrecision("lng"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("neighborhoods_district_name_idx").on(t.districtId, t.name)],
);

// ---------------------------------------------------------------------------
// Kullanıcılar, oturumlar, adresler
// ---------------------------------------------------------------------------
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 120 }).notNull(),
  email: varchar("email", { length: 160 }).notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  phone: varchar("phone", { length: 32 }),
  role: varchar("role", { length: 24 }).notNull().default("customer"), // customer | business | admin
  districtId: integer("district_id").references(() => districts.id),
  neighborhoodId: integer("neighborhood_id").references(() => neighborhoods.id),
  gamePoints: integer("game_points").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const sessions = pgTable(
  "sessions",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    token: varchar("token", { length: 128 }).notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("sessions_token_idx").on(t.token)],
);

export const addresses = pgTable("addresses", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  title: varchar("title", { length: 60 }).notNull(),
  provinceId: integer("province_id").references(() => provinces.id),
  districtId: integer("district_id").references(() => districts.id),
  neighborhoodId: integer("neighborhood_id").references(() => neighborhoods.id),
  addressLine: text("address_line").notNull(),
  lat: doublePrecision("lat"),
  lng: doublePrecision("lng"),
  isDefault: boolean("is_default").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

// ---------------------------------------------------------------------------
// Sanal markalar (müşterinin gördüğü dijital vitrin)
// ---------------------------------------------------------------------------
export const virtualBrands = pgTable("virtual_brands", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 80 }).notNull().unique(),
  name: varchar("name", { length: 120 }).notNull(),
  category: varchar("category", { length: 60 }).notNull(),
  description: text("description").notNull().default(""),
  coverImage: text("cover_image").notNull().default(""),
  logoImage: text("logo_image").notNull().default(""),
  isVerified: boolean("is_verified").notNull().default(false),
  isActive: boolean("is_active").notNull().default(true),
  rating: numeric("rating", { precision: 3, scale: 2 }).notNull().default("0"),
  reviewCount: integer("review_count").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

// ---------------------------------------------------------------------------
// Fiziksel işletmeler ve şubeler (siparişi hazırlayan gerçek operasyon)
// ---------------------------------------------------------------------------
export const physicalBusinesses = pgTable("physical_businesses", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 160 }).notNull(),
  ownerUserId: integer("owner_user_id").references(() => users.id),
  taxNumber: varchar("tax_number", { length: 40 }),
  isVerified: boolean("is_verified").notNull().default(false),
  status: varchar("status", { length: 24 }).notNull().default("pending"), // pending | active | suspended
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const businessBranches = pgTable("business_branches", {
  id: serial("id").primaryKey(),
  businessId: integer("business_id")
    .notNull()
    .references(() => physicalBusinesses.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 160 }).notNull(),
  provinceId: integer("province_id").references(() => provinces.id),
  districtId: integer("district_id").references(() => districts.id),
  neighborhoodId: integer("neighborhood_id").references(() => neighborhoods.id),
  addressLine: text("address_line").notNull().default(""),
  phone: varchar("phone", { length: 32 }),
  lat: doublePrecision("lat"),
  lng: doublePrecision("lng"),
  isOpen: boolean("is_open").notNull().default(true),
  acceptsOrders: boolean("accepts_orders").notNull().default(true),
  prepTimeMinutes: integer("prep_time_minutes").notNull().default(25),
  deliveryFee: numeric("delivery_fee", { precision: 10, scale: 2 }).notNull().default("0"),
  minOrder: numeric("min_order", { precision: 10, scale: 2 }).notNull().default("0"),
  // Hizmet verilen mahalle id listesi (teslimat bölgesi)
  serviceNeighborhoodIds: jsonb("service_neighborhood_ids").$type<number[]>().notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

// ---------------------------------------------------------------------------
// Tedarik anlaşmaları: sanal marka ↔ fiziksel şube
// ---------------------------------------------------------------------------
export const supplierAgreements = pgTable("supplier_agreements", {
  id: serial("id").primaryKey(),
  brandId: integer("brand_id")
    .notNull()
    .references(() => virtualBrands.id, { onDelete: "cascade" }),
  branchId: integer("branch_id")
    .notNull()
    .references(() => businessBranches.id, { onDelete: "cascade" }),
  status: varchar("status", { length: 24 }).notNull().default("pending"), // pending | active | rejected | expired
  prepTimeMinutes: integer("prep_time_minutes").notNull().default(25),
  deliveryRadiusKm: numeric("delivery_radius_km", { precision: 6, scale: 2 }).notNull().default("5"),
  priority: integer("priority").notNull().default(100),
  startDate: date("start_date"),
  endDate: date("end_date"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

// ---------------------------------------------------------------------------
// Ürünler (marka kataloğu; branchId doluysa şubeye özgü fiyat/stok)
// ---------------------------------------------------------------------------
export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  brandId: integer("brand_id")
    .notNull()
    .references(() => virtualBrands.id, { onDelete: "cascade" }),
  branchId: integer("branch_id").references(() => businessBranches.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 160 }).notNull(),
  description: text("description").notNull().default(""),
  category: varchar("category", { length: 60 }).notNull().default("Genel"),
  price: numeric("price", { precision: 10, scale: 2 }).notNull(),
  oldPrice: numeric("old_price", { precision: 10, scale: 2 }),
  image: text("image").notNull().default(""),
  isAvailable: boolean("is_available").notNull().default(true),
  stock: integer("stock").notNull().default(100),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

// ---------------------------------------------------------------------------
// Kampanyalar
// ---------------------------------------------------------------------------
export const campaigns = pgTable("campaigns", {
  id: serial("id").primaryKey(),
  brandId: integer("brand_id").references(() => virtualBrands.id, { onDelete: "cascade" }),
  branchId: integer("branch_id").references(() => businessBranches.id, { onDelete: "cascade" }),
  districtId: integer("district_id").references(() => districts.id),
  title: varchar("title", { length: 160 }).notNull(),
  description: text("description").notNull().default(""),
  discountType: varchar("discount_type", { length: 24 }).notNull().default("percent"), // percent | fixed | free_delivery
  discountValue: numeric("discount_value", { precision: 10, scale: 2 }).notNull().default("0"),
  image: text("image").notNull().default(""),
  startsAt: timestamp("starts_at", { withTimezone: true }).defaultNow().notNull(),
  endsAt: timestamp("ends_at", { withTimezone: true }),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

// ---------------------------------------------------------------------------
// Siparişler ve kalemler
// ---------------------------------------------------------------------------
export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  orderNo: varchar("order_no", { length: 24 }).notNull().unique(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  brandId: integer("brand_id")
    .notNull()
    .references(() => virtualBrands.id),
  branchId: integer("branch_id")
    .notNull()
    .references(() => businessBranches.id),
  addressId: integer("address_id").references(() => addresses.id),
  districtId: integer("district_id").references(() => districts.id),
  // received → sent_to_supplier → preparing → courier_assigned → courier_picked → on_the_way → delivered | cancelled
  status: varchar("status", { length: 32 }).notNull().default("received"),
  deliveryType: varchar("delivery_type", { length: 24 }).notNull().default("delivery"), // delivery | pickup
  courierType: varchar("courier_type", { length: 24 }).notNull().default("network"), // own | network | third_party | pickup
  subtotal: numeric("subtotal", { precision: 12, scale: 2 }).notNull().default("0"),
  deliveryFee: numeric("delivery_fee", { precision: 12, scale: 2 }).notNull().default("0"),
  discount: numeric("discount", { precision: 12, scale: 2 }).notNull().default("0"),
  total: numeric("total", { precision: 12, scale: 2 }).notNull().default("0"),
  note: text("note").notNull().default(""),
  deliveredAt: timestamp("delivered_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const orderItems = pgTable("order_items", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  productId: integer("product_id").references(() => products.id),
  productName: varchar("product_name", { length: 160 }).notNull(),
  unitPrice: numeric("unit_price", { precision: 10, scale: 2 }).notNull(),
  quantity: integer("quantity").notNull().default(1),
});

// ---------------------------------------------------------------------------
// Kurye ağı ve atamalar
// ---------------------------------------------------------------------------
export const couriers = pgTable("couriers", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 120 }).notNull(),
  phone: varchar("phone", { length: 32 }),
  type: varchar("type", { length: 24 }).notNull().default("network"), // own | network | third_party
  districtId: integer("district_id").references(() => districts.id),
  branchId: integer("branch_id").references(() => businessBranches.id),
  status: varchar("status", { length: 24 }).notNull().default("available"), // available | busy | offline
  completedDeliveries: integer("completed_deliveries").notNull().default(0),
  onTimeRate: numeric("on_time_rate", { precision: 5, scale: 2 }).notNull().default("100"),
  rating: numeric("rating", { precision: 3, scale: 2 }).notNull().default("0"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const courierAssignments = pgTable("courier_assignments", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  courierId: integer("courier_id")
    .notNull()
    .references(() => couriers.id),
  status: varchar("status", { length: 32 }).notNull().default("assigned"), // assigned | picked | on_the_way | delivered | failed
  assignedAt: timestamp("assigned_at", { withTimezone: true }).defaultNow().notNull(),
  pickedAt: timestamp("picked_at", { withTimezone: true }),
  deliveredAt: timestamp("delivered_at", { withTimezone: true }),
});

// ---------------------------------------------------------------------------
// İlçe yarışmaları ve puanlama
// ---------------------------------------------------------------------------
export const districtCompetitions = pgTable("district_competitions", {
  id: serial("id").primaryKey(),
  districtId: integer("district_id")
    .notNull()
    .references(() => districts.id, { onDelete: "cascade" }),
  title: varchar("title", { length: 160 }).notNull(),
  type: varchar("type", { length: 24 }).notNull().default("weekly"), // weekly | monthly | sponsored
  prize: text("prize").notNull().default(""),
  startsAt: timestamp("starts_at", { withTimezone: true }).defaultNow().notNull(),
  endsAt: timestamp("ends_at", { withTimezone: true }),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const districtScores = pgTable(
  "district_scores",
  {
    id: serial("id").primaryKey(),
    districtId: integer("district_id")
      .notNull()
      .references(() => districts.id, { onDelete: "cascade" }),
    competitionId: integer("competition_id").references(() => districtCompetitions.id, {
      onDelete: "cascade",
    }),
    score: integer("score").notNull().default(0),
    orderCount: integer("order_count").notNull().default(0),
    memberCount: integer("member_count").notNull().default(0),
    taskCount: integer("task_count").notNull().default(0),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("district_scores_unique_idx").on(t.districtId, t.competitionId)],
);

// Doğrulanmış ticari olaylar — puanların denetlenebilir kaynağı
export const scoreEvents = pgTable("score_events", {
  id: serial("id").primaryKey(),
  districtId: integer("district_id")
    .notNull()
    .references(() => districts.id, { onDelete: "cascade" }),
  userId: integer("user_id").references(() => users.id),
  orderId: integer("order_id").references(() => orders.id),
  source: varchar("source", { length: 40 }).notNull(), // order_delivered | task | new_member | new_business | campaign
  points: integer("points").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

// ---------------------------------------------------------------------------
// Oyunlar ve görevler
// ---------------------------------------------------------------------------
export const games = pgTable("games", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 80 }).notNull().unique(),
  name: varchar("name", { length: 120 }).notNull(),
  description: text("description").notNull().default(""),
  image: text("image").notNull().default(""),
  districtId: integer("district_id").references(() => districts.id),
  rewardPoints: integer("reward_points").notNull().default(50),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const gameParticipations = pgTable("game_participations", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  gameId: integer("game_id")
    .notNull()
    .references(() => games.id, { onDelete: "cascade" }),
  score: integer("score").notNull().default(0),
  completed: boolean("completed").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const tasks = pgTable("tasks", {
  id: serial("id").primaryKey(),
  title: varchar("title", { length: 160 }).notNull(),
  description: text("description").notNull().default(""),
  type: varchar("type", { length: 24 }).notNull().default("daily"), // daily | regional | sponsor | discovery
  districtId: integer("district_id").references(() => districts.id),
  brandId: integer("brand_id").references(() => virtualBrands.id),
  rewardPoints: integer("reward_points").notNull().default(25),
  isActive: boolean("is_active").notNull().default(true),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const taskCompletions = pgTable(
  "task_completions",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    taskId: integer("task_id")
      .notNull()
      .references(() => tasks.id, { onDelete: "cascade" }),
    status: varchar("status", { length: 24 }).notNull().default("pending"), // pending | approved | rejected
    points: integer("points").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("task_completions_user_task_idx").on(t.userId, t.taskId)],
);

// ---------------------------------------------------------------------------
// Hakedişler (oyun puanı / görev ödülü / bekleyen / onaylanan / ödenen ayrı)
// ---------------------------------------------------------------------------
export const earnings = pgTable("earnings", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  type: varchar("type", { length: 32 }).notNull(), // game | task | order_cashback | referral
  amount: numeric("amount", { precision: 12, scale: 2 }).notNull().default("0"),
  points: integer("points").notNull().default(0),
  status: varchar("status", { length: 24 }).notNull().default("pending"), // pending | approved | paid | rejected
  description: text("description").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

// ---------------------------------------------------------------------------
// Değerlendirmeler
// ---------------------------------------------------------------------------
export const reviews = pgTable("reviews", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  brandId: integer("brand_id")
    .notNull()
    .references(() => virtualBrands.id, { onDelete: "cascade" }),
  orderId: integer("order_id").references(() => orders.id),
  rating: integer("rating").notNull(),
  comment: text("comment").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

// Puanlama kuralları (admin tarafından yapılandırılabilir)
export const scoringRules = pgTable("scoring_rules", {
  id: serial("id").primaryKey(),
  key: varchar("key", { length: 60 }).notNull().unique(),
  label: varchar("label", { length: 120 }).notNull(),
  points: integer("points").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});
