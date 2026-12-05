import "dotenv/config";
import { db } from "./index";
import { sql } from "drizzle-orm";
import { scryptSync, randomBytes } from "crypto";
import * as s from "./schema";

function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

const IMG = (id: number) =>
  `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200`;

async function main() {
  // Temizle (bağımlılık sırası önemli — CASCADE ile tek komut)
  await db.execute(
    sql`TRUNCATE TABLE score_events, district_scores, district_competitions, courier_assignments, couriers, order_items, orders, task_completions, tasks, game_participations, games, earnings, reviews, campaigns, products, supplier_agreements, business_branches, physical_businesses, virtual_brands, addresses, sessions, users, neighborhoods, districts, provinces, scoring_rules RESTART IDENTITY CASCADE`,
  );

  // --- İl ---
  const [istanbul] = await db.insert(s.provinces).values({ name: "İstanbul", plateCode: 34 }).returning();
  const [ankara] = await db.insert(s.provinces).values({ name: "Ankara", plateCode: 6 }).returning();

  // --- İlçeler ---
  const districtNames = ["Kadıköy", "Beşiktaş", "Üsküdar", "Ataşehir", "Şişli"];
  const districts: Record<string, number> = {};
  for (const name of districtNames) {
    const [d] = await db.insert(s.districts).values({ provinceId: istanbul.id, name }).returning();
    districts[name] = d.id;
  }
  const ankaraDistricts: Record<string, number> = {};
  for (const name of ["Çankaya", "Keçiören", "Yenimahalle"]) {
    const [d] = await db.insert(s.districts).values({ provinceId: ankara.id, name }).returning();
    ankaraDistricts[name] = d.id;
  }

  // --- Mahalleler ---
  const neighborhoodNames: Record<string, string[]> = {
    Kadıköy: ["Caferağa", "Moda", "Osmanağa", "Rasimpaşa", "Fenerbahçe", "Kozyatağı"],
    Beşiktaş: ["Levent", "Bebek", "Arnavutköy", "Dikilitaş", "Sinanpaşa"],
    Üsküdar: ["Altunizade", "Kuzguncuk", "Salacak", "Çengelköy"],
    Ataşehir: ["Kayışdağı", "İçerenköy", "Barbaros"],
    Şişli: ["Nişantaşı", "Mecidiyeköy", "Osmanbey", "Esentepe"],
  };
  const neighborhoodCoords: Record<string, [number, number]> = {
    "Kadıköy/Caferağa": [40.987, 29.028], "Kadıköy/Moda": [40.9845, 29.0255],
    "Kadıköy/Osmanağa": [40.989, 29.026], "Kadıköy/Rasimpaşa": [40.9905, 29.0245],
    "Kadıköy/Fenerbahçe": [40.977, 29.033], "Kadıköy/Kozyatağı": [40.966, 29.105],
    "Beşiktaş/Levent": [41.077, 29.01], "Beşiktaş/Bebek": [41.076, 29.043],
    "Beşiktaş/Arnavutköy": [41.048, 29.038], "Beşiktaş/Dikilitaş": [41.045, 29.012],
    "Beşiktaş/Sinanpaşa": [41.0422, 29.0067],
    "Üsküdar/Altunizade": [41.0265, 29.035], "Üsküdar/Kuzguncuk": [41.034, 29.028],
    "Üsküdar/Salacak": [41.023, 29.015], "Üsküdar/Çengelköy": [41.045, 29.052],
    "Ataşehir/Kayışdağı": [40.992, 29.127], "Ataşehir/İçerenköy": [40.995, 29.115],
    "Ataşehir/Barbaros": [40.99, 29.13],
    "Şişli/Nişantaşı": [41.056, 28.995], "Şişli/Mecidiyeköy": [41.066, 28.99],
    "Şişli/Osmanbey": [41.052, 28.985], "Şişli/Esentepe": [41.062, 28.982],
  };
  const neighborhoods: Record<string, number> = {};
  for (const [district, names] of Object.entries(neighborhoodNames)) {
    for (const name of names) {
      const [lat, lng] = neighborhoodCoords[`${district}/${name}`] ?? [40.99, 29.02];
      const [n] = await db
        .insert(s.neighborhoods)
        .values({ districtId: districts[district], name, lat, lng })
        .returning();
      neighborhoods[`${district}/${name}`] = n.id;
    }
  }

  // --- Kullanıcılar ---
  const [demoUser] = await db
    .insert(s.users)
    .values({
      name: "Demo Kullanıcı",
      email: "demo@dampingvar.com",
      passwordHash: hashPassword("demo1234"),
      phone: "0532 000 00 00",
      role: "customer",
      districtId: districts["Kadıköy"],
      neighborhoodId: neighborhoods["Kadıköy/Caferağa"],
    })
    .returning();
  const [bizUser] = await db
    .insert(s.users)
    .values({
      name: "Kadıköy Lezzet İşletmeleri",
      email: "isletme@dampingvar.com",
      passwordHash: hashPassword("isletme1234"),
      phone: "0216 000 00 00",
      role: "business",
      districtId: districts["Kadıköy"],
    })
    .returning();
  const [adminUser] = await db
    .insert(s.users)
    .values({
      name: "DampingVar Admin",
      email: "admin@dampingvar.com",
      passwordHash: hashPassword("admin1234"),
      role: "admin",
    })
    .returning();

  await db.insert(s.addresses).values([
    {
      userId: demoUser.id,
      title: "Ev",
      provinceId: istanbul.id,
      districtId: districts["Kadıköy"],
      neighborhoodId: neighborhoods["Kadıköy/Caferağa"],
      addressLine: "Caferağa Mah. Moda Cad. No:12 D:4, Kadıköy / İstanbul",
      lat: 40.987,
      lng: 29.028,
      isDefault: true,
    },
    {
      userId: demoUser.id,
      title: "İş",
      provinceId: istanbul.id,
      districtId: districts["Kadıköy"],
      neighborhoodId: neighborhoods["Kadıköy/Osmanağa"],
      addressLine: "Osmanağa Mah. Serasker Cad. No:48, Kadıköy / İstanbul",
      lat: 40.989,
      lng: 29.026,
    },
  ]);

  // --- Fiziksel işletmeler ---
  const [biz1] = await db
    .insert(s.physicalBusinesses)
    .values({ name: "Kadıköy Lezzet İşletmeleri A.Ş.", ownerUserId: bizUser.id, taxNumber: "1234567890", isVerified: true, status: "active" })
    .returning();
  const [biz2] = await db
    .insert(s.physicalBusinesses)
    .values({ name: "Moda Gıda Sanayi ve Tic. Ltd.", isVerified: true, status: "active" })
    .returning();
  const [biz3] = await db
    .insert(s.physicalBusinesses)
    .values({ name: "Anadolu Yakası Market Zinciri", isVerified: true, status: "active" })
    .returning();
  const [biz4] = await db
    .insert(s.physicalBusinesses)
    .values({ name: "Beşiktaş Kahve & Tatlı Evi", isVerified: false, status: "active" })
    .returning();

  // --- Sanal markalar ---
  const brandDefs = [
    { slug: "damping-doner", name: "Damping Döner", category: "Restoran", cover: IMG(37655015), desc: "Odun ateşinde pişen döner, dürüm ve tabak çeşitleri. Kadıköy'den sofranıza." },
    { slug: "damping-burger", name: "Damping Burger", category: "Restoran", cover: IMG(2469096), desc: "Günlük taze dana eti, brioche ekmek ve özel soslarıyla burger keyfi." },
    { slug: "damping-pizza", name: "Damping Pizza", category: "Restoran", cover: IMG(6223172), desc: "Taş fırında, ince hamur ve bol malzemeli pizzalar." },
    { slug: "damping-pide-kebap", name: "Damping Pide & Kebap", category: "Restoran", cover: IMG(11989697), desc: "Karadeniz pidesi ve mangal kebapları, köz ateşinden." },
    { slug: "damping-kokorec", name: "Damping Kokoreç", category: "Sokak Lezzeti", cover: IMG(8707683), desc: "Usta işi kokoreç, şiş ve ızgara çeşitleri." },
    { slug: "damping-cigkofte", name: "Damping Çiğköfte", category: "Sokak Lezzeti", cover: IMG(38337105), desc: "El yapımı çiğköfte, dürüm ve tabak seçenekleri." },
    { slug: "damping-market", name: "Damping Market", category: "Market", cover: IMG(9705821), desc: "Günlük taze sebze-meyve ve temel gıda ihtiyaçları kapınıza." },
    { slug: "damping-kuruyemis", name: "Damping Kuruyemiş", category: "Market", cover: IMG(18690566), desc: "Taze kavrum kuruyemiş, kuru meyve ve baharatlar." },
    { slug: "damping-kahve", name: "Damping Kahve", category: "Kafe", cover: IMG(34742598), desc: "Türk kahvesi, filtre kahve ve tatlı ikilileri." },
    { slug: "damping-tatli", name: "Damping Tatlı", category: "Tatlıcı", cover: IMG(37347581), desc: "Gaziantep usulü baklava ve sütlü tatlılar." },
    { slug: "damping-giyim", name: "Damping Giyim", category: "Moda", cover: IMG(11911863), desc: "Sezonun trend parçaları, uygun fiyatlarla." },
    { slug: "damping-kozmetik", name: "Damping Kozmetik", category: "Kozmetik", cover: IMG(1571585), desc: "Cilt bakımı ve makyaj ürünlerinde seçkin markalar." },
  ];
  const brands: Record<string, number> = {};
  for (const b of brandDefs) {
    const [row] = await db
      .insert(s.virtualBrands)
      .values({
        slug: b.slug,
        name: b.name,
        category: b.category,
        description: b.desc,
        coverImage: b.cover,
        isVerified: true,
        isActive: true,
        rating: "4.80",
        reviewCount: 120 + Math.floor(Math.random() * 400),
      })
      .returning();
    brands[b.slug] = row.id;
  }

  // --- Şubeler ---
  type BranchDef = {
    businessId: number; name: string; district: string; neighborhood: string;
    lat: number; lng: number; fee: string; prep: number; serves: string[];
  };
  const branchDefs: BranchDef[] = [
    { businessId: biz1.id, name: "Damping Döner – Kadıköy Şubesi", district: "Kadıköy", neighborhood: "Caferağa", lat: 40.9872, lng: 29.0282, fee: "19.90", prep: 20, serves: ["Kadıköy/Caferağa", "Kadıköy/Moda", "Kadıköy/Osmanağa", "Kadıköy/Rasimpaşa"] },
    { businessId: biz1.id, name: "Damping Döner – Moda Şubesi", district: "Kadıköy", neighborhood: "Moda", lat: 40.9845, lng: 29.0255, fee: "24.90", prep: 25, serves: ["Kadıköy/Moda", "Kadıköy/Caferağa", "Kadıköy/Fenerbahçe"] },
    { businessId: biz2.id, name: "Damping Döner – Üsküdar Şubesi", district: "Üsküdar", neighborhood: "Salacak", lat: 41.023, lng: 29.015, fee: "29.90", prep: 30, serves: ["Üsküdar/Salacak", "Üsküdar/Altunizade"] },
    { businessId: biz1.id, name: "Damping Burger – Kadıköy Şubesi", district: "Kadıköy", neighborhood: "Osmanağa", lat: 40.9892, lng: 29.0262, fee: "19.90", prep: 15, serves: ["Kadıköy/Caferağa", "Kadıköy/Osmanağa", "Kadıköy/Rasimpaşa", "Kadıköy/Moda"] },
    { businessId: biz4.id, name: "Damping Burger – Beşiktaş Şubesi", district: "Beşiktaş", neighborhood: "Sinanpaşa", lat: 41.0422, lng: 29.0067, fee: "24.90", prep: 18, serves: ["Beşiktaş/Sinanpaşa", "Beşiktaş/Dikilitaş", "Beşiktaş/Levent"] },
    { businessId: biz2.id, name: "Damping Pizza – Kadıköy Şubesi", district: "Kadıköy", neighborhood: "Moda", lat: 40.9848, lng: 29.026, fee: "24.90", prep: 30, serves: ["Kadıköy/Moda", "Kadıköy/Caferağa", "Kadıköy/Fenerbahçe", "Kadıköy/Kozyatağı"] },
    { businessId: biz2.id, name: "Damping Pizza – Ataşehir Şubesi", district: "Ataşehir", neighborhood: "Kayışdağı", lat: 40.992, lng: 29.127, fee: "29.90", prep: 35, serves: ["Ataşehir/Kayışdağı", "Ataşehir/İçerenköy", "Ataşehir/Barbaros"] },
    { businessId: biz1.id, name: "Damping Pide & Kebap – Kadıköy Şubesi", district: "Kadıköy", neighborhood: "Rasimpaşa", lat: 40.9905, lng: 29.0245, fee: "19.90", prep: 25, serves: ["Kadıköy/Rasimpaşa", "Kadıköy/Osmanağa", "Kadıköy/Caferağa"] },
    { businessId: biz1.id, name: "Damping Kokoreç – Kadıköy Şubesi", district: "Kadıköy", neighborhood: "Caferağa", lat: 40.9868, lng: 29.0275, fee: "19.90", prep: 20, serves: ["Kadıköy/Caferağa", "Kadıköy/Moda", "Kadıköy/Osmanağa"] },
    { businessId: biz2.id, name: "Damping Çiğköfte – Üsküdar Şubesi", district: "Üsküdar", neighborhood: "Altunizade", lat: 41.0265, lng: 29.035, fee: "19.90", prep: 10, serves: ["Üsküdar/Altunizade", "Üsküdar/Kuzguncuk", "Üsküdar/Çengelköy"] },
    { businessId: biz3.id, name: "Damping Market – Kadıköy Şubesi", district: "Kadıköy", neighborhood: "Kozyatağı", lat: 40.966, lng: 29.105, fee: "14.90", prep: 15, serves: ["Kadıköy/Kozyatağı", "Kadıköy/Fenerbahçe", "Ataşehir/Kayışdağı"] },
    { businessId: biz3.id, name: "Damping Market – Ataşehir Şubesi", district: "Ataşehir", neighborhood: "İçerenköy", lat: 40.995, lng: 29.115, fee: "14.90", prep: 15, serves: ["Ataşehir/İçerenköy", "Ataşehir/Barbaros", "Kadıköy/Kozyatağı"] },
    { businessId: biz3.id, name: "Damping Kuruyemiş – Kadıköy Şubesi", district: "Kadıköy", neighborhood: "Osmanağa", lat: 40.9885, lng: 29.025, fee: "19.90", prep: 10, serves: ["Kadıköy/Osmanağa", "Kadıköy/Caferağa", "Kadıköy/Rasimpaşa"] },
    { businessId: biz4.id, name: "Damping Kahve – Beşiktaş Şubesi", district: "Beşiktaş", neighborhood: "Arnavutköy", lat: 41.048, lng: 29.038, fee: "19.90", prep: 10, serves: ["Beşiktaş/Arnavutköy", "Beşiktaş/Bebek", "Beşiktaş/Sinanpaşa"] },
    { businessId: biz4.id, name: "Damping Kahve – Kadıköy Şubesi", district: "Kadıköy", neighborhood: "Moda", lat: 40.9842, lng: 29.0248, fee: "19.90", prep: 10, serves: ["Kadıköy/Moda", "Kadıköy/Caferağa", "Kadıköy/Fenerbahçe"] },
    { businessId: biz4.id, name: "Damping Tatlı – Beşiktaş Şubesi", district: "Beşiktaş", neighborhood: "Levent", lat: 41.077, lng: 29.01, fee: "24.90", prep: 15, serves: ["Beşiktaş/Levent", "Şişli/Esentepe", "Şişli/Nişantaşı"] },
    { businessId: biz4.id, name: "Damping Tatlı – Şişli Şubesi", district: "Şişli", neighborhood: "Nişantaşı", lat: 41.056, lng: 28.995, fee: "24.90", prep: 15, serves: ["Şişli/Nişantaşı", "Şişli/Osmanbey", "Şişli/Mecidiyeköy"] },
    { businessId: biz3.id, name: "Damping Giyim – Şişli Şubesi", district: "Şişli", neighborhood: "Mecidiyeköy", lat: 41.066, lng: 28.99, fee: "29.90", prep: 20, serves: ["Şişli/Mecidiyeköy", "Şişli/Esentepe", "Şişli/Osmanbey"] },
    { businessId: biz3.id, name: "Damping Kozmetik – Kadıköy Şubesi", district: "Kadıköy", neighborhood: "Caferağa", lat: 40.9875, lng: 29.0288, fee: "19.90", prep: 15, serves: ["Kadıköy/Caferağa", "Kadıköy/Moda", "Kadıköy/Osmanağa"] },
  ];
  const branches: Record<string, number> = {};
  for (const b of branchDefs) {
    const [row] = await db
      .insert(s.businessBranches)
      .values({
        businessId: b.businessId,
        name: b.name,
        provinceId: istanbul.id,
        districtId: districts[b.district],
        neighborhoodId: neighborhoods[`${b.district}/${b.neighborhood}`],
        addressLine: `${b.neighborhood} Mah. Atatürk Cad. No:24, ${b.district} / İstanbul`,
        phone: "0216 000 00 00",
        lat: b.lat,
        lng: b.lng,
        isOpen: true,
        acceptsOrders: true,
        prepTimeMinutes: b.prep,
        deliveryFee: b.fee,
        minOrder: "50.00",
        serviceNeighborhoodIds: b.serves.map((k) => neighborhoods[k]),
      })
      .returning();
    branches[b.name] = row.id;
  }

  // --- Tedarik anlaşmaları (sanal marka ↔ şube) ---
  const agreementMap: Record<string, string[]> = {
    "damping-doner": ["Damping Döner – Kadıköy Şubesi", "Damping Döner – Moda Şubesi", "Damping Döner – Üsküdar Şubesi"],
    "damping-burger": ["Damping Burger – Kadıköy Şubesi", "Damping Burger – Beşiktaş Şubesi"],
    "damping-pizza": ["Damping Pizza – Kadıköy Şubesi", "Damping Pizza – Ataşehir Şubesi"],
    "damping-pide-kebap": ["Damping Pide & Kebap – Kadıköy Şubesi"],
    "damping-kokorec": ["Damping Kokoreç – Kadıköy Şubesi"],
    "damping-cigkofte": ["Damping Çiğköfte – Üsküdar Şubesi"],
    "damping-market": ["Damping Market – Kadıköy Şubesi", "Damping Market – Ataşehir Şubesi"],
    "damping-kuruyemis": ["Damping Kuruyemiş – Kadıköy Şubesi"],
    "damping-kahve": ["Damping Kahve – Beşiktaş Şubesi", "Damping Kahve – Kadıköy Şubesi"],
    "damping-tatli": ["Damping Tatlı – Beşiktaş Şubesi", "Damping Tatlı – Şişli Şubesi"],
    "damping-giyim": ["Damping Giyim – Şişli Şubesi"],
    "damping-kozmetik": ["Damping Kozmetik – Kadıköy Şubesi"],
  };
  for (const [slug, branchNames] of Object.entries(agreementMap)) {
    for (const [i, bn] of branchNames.entries()) {
      await db.insert(s.supplierAgreements).values({
        brandId: brands[slug],
        branchId: branches[bn],
        status: "active",
        prepTimeMinutes: 25,
        deliveryRadiusKm: "6.00",
        priority: 10 + i * 10,
        startDate: "2026-01-01",
        endDate: "2027-01-01",
      });
    }
  }

  // --- Ürünler ---
  const productDefs: Record<string, { name: string; desc: string; cat: string; price: string; old?: string; img: number; stock?: number }[]> = {
    "damping-doner": [
      { name: "Döner Tabak", desc: "Odun ateşinde döner, pilav, közlenmiş domates ve biber", cat: "Tabak", price: "289.90", old: "340.00", img: 18062062 },
      { name: "Döner Dürüm", desc: "Lavaşta döner, sumaklı soğan, marul ve özel sos", cat: "Dürüm", price: "189.90", img: 38337105 },
      { name: "İskender Tabak", desc: "Tereyağlı domates sosu ve yoğurt ile Bursa usulü", cat: "Tabak", price: "329.90", img: 37329604 },
      { name: "Döner Ekmek Arası", desc: "Taze ekmekte döner, turşu ve patates kızartması", cat: "Ekmek Arası", price: "169.90", img: 15202777 },
      { name: "Karışık Izgara Tabak", desc: "Döner, tavuk şiş ve köfte bir arada", cat: "Tabak", price: "389.90", img: 32801356 },
    ],
    "damping-burger": [
      { name: "Klasik Cheeseburger", desc: "150 gr dana eti, cheddar, turşu ve özel sos", cat: "Burger", price: "229.90", img: 40690540 },
      { name: "Damping Special Burger", desc: "Çift katlı dana eti, füme et ve karamelize soğan", cat: "Burger", price: "299.90", old: "350.00", img: 8305726 },
      { name: "Tavuk Burger", desc: "Çıtır tavuk, ranch sos ve coleslaw", cat: "Burger", price: "199.90", img: 2469096 },
      { name: "İkili Menü", desc: "2 burger, 2 patates ve 2 içecek", cat: "Menü", price: "449.90", img: 2299981 },
    ],
    "damping-pizza": [
      { name: "Karışık Pizza", desc: "Sucuk, mantar, biber ve mozzarella", cat: "Pizza", price: "279.90", img: 1566837 },
      { name: "Margherita", desc: "Domates sosu, mozzarella ve fesleğen", cat: "Pizza", price: "219.90", img: 29626980 },
      { name: "Kavurma Pizza", desc: "Taş fırında kavurma ve kaşar", cat: "Pizza", price: "309.90", old: "360.00", img: 6605187 },
      { name: "Acılı Sucuk Pizza", desc: "Acı sucuk, jalapeno ve kırmızı soğan", cat: "Pizza", price: "289.90", img: 6223172 },
    ],
    "damping-pide-kebap": [
      { name: "Kıymalı Pide", desc: "Taş fırında, bol kıymalı ve tereyağlı", cat: "Pide", price: "249.90", img: 11989697 },
      { name: "Adana Kebap", desc: "Acılı kıyma, közde pişmiş, lavaş ile", cat: "Kebap", price: "319.90", img: 18719656 },
      { name: "Tavuk Şiş", desc: "Marine edilmiş tavuk şiş ve ızgara sebze", cat: "Kebap", price: "259.90", img: 8707683 },
      { name: "Karışık Mangal", desc: "Adana, şiş ve köfte karışık tabak", cat: "Kebap", price: "429.90", old: "490.00", img: 38843568 },
    ],
    "damping-kokorec": [
      { name: "Kokoreç Ekmek Arası", desc: "Baharatlı kokoreç, biber ve domates", cat: "Ekmek Arası", price: "179.90", img: 8707683 },
      { name: "Kokoreç Tabak", desc: "Izgara kokoreç, patates ve yeşillik", cat: "Tabak", price: "249.90", img: 11989697 },
      { name: "Şiş Kokoreç", desc: "Şişte kokoreç ve ızgara sebzeler", cat: "Tabak", price: "269.90", img: 18719656 },
    ],
    "damping-cigkofte": [
      { name: "Çiğköfte Dürüm", desc: "El yapımı çiğköfte, nar ekşisi ve yeşillik", cat: "Dürüm", price: "119.90", img: 38337105 },
      { name: "Çiğköfte Tabak", desc: "Çiğköfte, marul, maydanoz ve limon", cat: "Tabak", price: "149.90", img: 15202777 },
      { name: "Acılı Çiğköfte Dürüm", desc: "Ekstra acılı, isotlu çiğköfte", cat: "Dürüm", price: "129.90", img: 18062062 },
    ],
    "damping-market": [
      { name: "Günlük Sebze Paketi", desc: "Mevsim sebzeleri, 2 kg karışık", cat: "Sebze", price: "159.90", img: 9705821 },
      { name: "Taze Meyve Paketi", desc: "Mevsim meyveleri, 2 kg karışık", cat: "Meyve", price: "189.90", img: 37321079 },
      { name: "Kahvaltılık Seti", desc: "Peynir, zeytin, bal ve reçel çeşitleri", cat: "Kahvaltı", price: "349.90", old: "420.00", img: 33214226 },
      { name: "Yeşillik Paketi", desc: "Marul, maydanoz, roka ve dereotu", cat: "Sebze", price: "59.90", img: 31930013 },
    ],
    "damping-kuruyemis": [
      { name: "Antep Fıstığı 500 gr", desc: "Tuzlu, taze kavrum", cat: "Kuruyemiş", price: "449.90", img: 18690566 },
      { name: "Kaju 500 gr", desc: "Kavrulmuş, tuzsuz", cat: "Kuruyemiş", price: "399.90", img: 36870365 },
      { name: "Karışık Kuruyemiş 1 kg", desc: "Fındık, badem, kaju ve fıstık karışımı", cat: "Kuruyemiş", price: "649.90", old: "750.00", img: 13423458 },
      { name: "Kuru Kayısı 500 gr", desc: "Gün kurusu, doğal tatlı", cat: "Kuru Meyve", price: "179.90", img: 12944614 },
    ],
    "damping-kahve": [
      { name: "Türk Kahvesi", desc: "Cezvede, geleneksel pişirim", cat: "Türk Kahvesi", price: "69.90", img: 15209260 },
      { name: "Filtre Kahve", desc: "Günlük demleme, 400 ml", cat: "Filtre", price: "89.90", img: 34742598 },
      { name: "Latte", desc: "Espresso ve buharlanmış süt", cat: "Espresso", price: "99.90", img: 28486854 },
      { name: "Kahve + Tatlı İkilisi", desc: "Türk kahvesi ve günlük tatlı", cat: "İkili", price: "129.90", old: "160.00", img: 28486843 },
    ],
    "damping-tatli": [
      { name: "Antep Baklavası 500 gr", desc: "Fıstıklı, Gaziantep usulü", cat: "Baklava", price: "389.90", img: 37347581 },
      { name: "Karışık Tatlı Tepsisi", desc: "Baklava, lokum ve sütlü tatlılar", cat: "Karışık", price: "459.90", img: 33317234 },
      { name: "Fıstıklı Baklava 1 kg", desc: "Aile boyu, bol fıstıklı", cat: "Baklava", price: "699.90", old: "820.00", img: 35712797 },
      { name: "Sütlü Nuriye", desc: "Sütlü şerbetli, fıstıklı", cat: "Sütlü Tatlı", price: "329.90", img: 37347576 },
    ],
    "damping-giyim": [
      { name: "Oversize Kazak", desc: "Yumuşak dokulu, unisex", cat: "Üst Giyim", price: "599.90", img: 11911863 },
      { name: "Denim Ceket", desc: "Klasik kesim, sezon modeli", cat: "Dış Giyim", price: "899.90", old: "1199.00", img: 1488470 },
      { name: "Keten Gömlek", desc: "Nefes alan keten, slim fit", cat: "Üst Giyim", price: "449.90", img: 3965545 },
      { name: "Triko Hırka", desc: "Renkli, rahat kesim", cat: "Üst Giyim", price: "549.90", img: 8387807 },
    ],
    "damping-kozmetik": [
      { name: "Mat Ruj Seti", desc: "6'lı, kalıcı mat bitiş", cat: "Makyaj", price: "249.90", img: 1571585 },
      { name: "Cilt Bakım Seti", desc: "Temizleyici, serum ve nemlendirici", cat: "Cilt Bakımı", price: "449.90", old: "599.00", img: 30408335 },
      { name: "Fondöten & Kapatıcı", desc: "Doğal görünüm, SPF 15", cat: "Makyaj", price: "329.90", img: 12969358 },
      { name: "Makyaj Paleti", desc: "Far, allık ve highlighter seti", cat: "Makyaj", price: "399.90", img: 40949045 },
    ],
  };
  for (const [slug, items] of Object.entries(productDefs)) {
    for (const p of items) {
      await db.insert(s.products).values({
        brandId: brands[slug],
        name: p.name,
        description: p.desc,
        category: p.cat,
        price: p.price,
        oldPrice: p.old ?? null,
        image: IMG(p.img),
        isAvailable: true,
        stock: p.stock ?? 100,
      });
    }
  }

  // --- Kampanyalar ---
  const campaignDefs = [
    { brand: "damping-doner", title: "İlk Siparişe %25 İndirim", desc: "Kadıköy şubelerinde ilk siparişinize özel", type: "percent", value: "25", img: IMG(18062062), district: "Kadıköy" },
    { brand: "damping-burger", title: "İkili Menüde Patates Hediye", desc: "Her ikili menüde patates kızartması bizden", type: "fixed", value: "40", img: IMG(40690540), district: "Kadıköy" },
    { brand: "damping-pizza", title: "2 Pizza Al 1 Öde", desc: "Taş fırın pizzalarda hafta içi fırsatı", type: "percent", value: "50", img: IMG(1566837), district: "Kadıköy" },
    { brand: "damping-market", title: "150 ₺ Üzeri Ücretsiz Teslimat", desc: "Market siparişlerinde teslimat ücreti yok", type: "free_delivery", value: "0", img: IMG(9705821), district: "Kadıköy" },
    { brand: "damping-kahve", title: "Kahve + Tatlı %20", desc: "Beşiktaş şubesinde kahve-tatlı ikilisi", type: "percent", value: "20", img: IMG(28486843), district: "Beşiktaş" },
    { brand: "damping-tatli", title: "Baklavada %15", desc: "1 kg ve üzeri baklava siparişlerinde", type: "percent", value: "15", img: IMG(35712797), district: "Beşiktaş" },
    { brand: "damping-kuruyemis", title: "1 kg Karışıkta %20", desc: "Karışık kuruyemiş paketlerinde", type: "percent", value: "20", img: IMG(13423458), district: "Kadıköy" },
    { brand: "damping-giyim", title: "Sezon Sonu %40", desc: "Şişli şubesinde seçili ürünlerde", type: "percent", value: "40", img: IMG(1488470), district: "Şişli" },
  ];
  for (const c of campaignDefs) {
    await db.insert(s.campaigns).values({
      brandId: brands[c.brand],
      districtId: districts[c.district],
      title: c.title,
      description: c.desc,
      discountType: c.type,
      discountValue: c.value,
      image: c.img,
      isActive: true,
      endsAt: new Date(Date.now() + 21 * 24 * 3600 * 1000),
    });
  }

  // --- Kuryeler ---
  const courierDefs = [
    { name: "Murat K.", type: "network", district: "Kadıköy", done: 342, rate: "98.50", rating: "4.90" },
    { name: "Serkan D.", type: "network", district: "Kadıköy", done: 287, rate: "97.20", rating: "4.80" },
    { name: "Elif A.", type: "network", district: "Beşiktaş", done: 198, rate: "99.10", rating: "4.95" },
    { name: "Hasan Y.", type: "own", district: "Kadıköy", done: 156, rate: "96.80", rating: "4.70" },
    { name: "Zeynep T.", type: "third_party", district: "Üsküdar", done: 421, rate: "95.40", rating: "4.75" },
    { name: "Emre S.", type: "network", district: "Ataşehir", done: 134, rate: "98.00", rating: "4.85" },
  ];
  for (const c of courierDefs) {
    await db.insert(s.couriers).values({
      name: c.name,
      phone: "0532 000 00 00",
      type: c.type,
      districtId: districts[c.district],
      status: "available",
      completedDeliveries: c.done,
      onTimeRate: c.rate,
      rating: c.rating,
    });
  }

  // --- Yarışmalar ve ilçe puanları (prototip verisi) ---
  const scoreDefs: Record<string, { score: number; orders: number; members: number; tasks: number }> = {
    Kadıköy: { score: 18450, orders: 1240, members: 3420, tasks: 890 },
    Beşiktaş: { score: 15230, orders: 980, members: 2680, tasks: 720 },
    Üsküdar: { score: 12840, orders: 860, members: 2310, tasks: 610 },
    Ataşehir: { score: 9640, orders: 620, members: 1740, tasks: 480 },
    Şişli: { score: 8120, orders: 540, members: 1520, tasks: 390 },
  };
  for (const [district, sc] of Object.entries(scoreDefs)) {
    const [comp] = await db
      .insert(s.districtCompetitions)
      .values({
        districtId: districts[district],
        title: `${district} Haftalık Bölge Yarışı`,
        type: "weekly",
        prize: "Haftanın kazanan ilçesine DampingVar Çarşı'da ücretsiz vitrin + 10.000 ₺ bölge ödülü",
        startsAt: new Date(Date.now() - 2 * 24 * 3600 * 1000),
        endsAt: new Date(Date.now() + 5 * 24 * 3600 * 1000),
        isActive: true,
      })
      .returning();
    await db.insert(s.districtScores).values({
      districtId: districts[district],
      competitionId: comp.id,
      score: sc.score,
      orderCount: sc.orders,
      memberCount: sc.members,
      taskCount: sc.tasks,
    });
    await db.insert(s.scoreEvents).values([
      { districtId: districts[district], source: "order_delivered", points: Math.round(sc.score * 0.6) },
      { districtId: districts[district], source: "task", points: Math.round(sc.score * 0.25) },
      { districtId: districts[district], source: "new_member", points: Math.round(sc.score * 0.15) },
    ]);
  }

  // --- Oyunlar ---
  const gameDefs = [
    { slug: "bas-gaza", name: "Bas Gaza", desc: "Kurye rotasında hız ve doğruluk yarışı. Zamanında teslimat puanları toplar.", img: IMG(32801356), reward: 150 },
    { slug: "bolge-yarisi", name: "Bölge Yarışı", desc: "İlçeni temsil et, görevleri tamamla, ilçeni zirveye taşı.", img: IMG(8422595), reward: 200 },
    { slug: "gunluk-gorev-yarisi", name: "Günlük Görev Yarışı", desc: "Her gün yenilenen görevleri tamamla, günlük liderliğe oyna.", img: IMG(9052606), reward: 100 },
    { slug: "magaza-kesif-oyunu", name: "Mağaza Keşif Oyunu", desc: "Çarşıdaki mağazaları keşfet, gizli kampanyaları yakala.", img: IMG(13126977), reward: 120 },
    { slug: "kampanya-avi", name: "Kampanya Avı", desc: "Bölgendeki aktif kampanyaları bul ve ilk kullanan ol.", img: IMG(13285293), reward: 80 },
    { slug: "takim-yarismalari", name: "Takım Yarışmaları", desc: "Arkadaşlarınla takım kur, sponsorlu yarışmalarda yarış.", img: IMG(14356701), reward: 250 },
  ];
  for (const g of gameDefs) {
    await db.insert(s.games).values({
      slug: g.slug,
      name: g.name,
      description: g.desc,
      image: g.img,
      rewardPoints: g.reward,
      isActive: true,
    });
  }

  // --- Görevler ---
  const taskDefs = [
    { title: "İlk siparişini ver", desc: "Çarşıdan ilk siparişini tamamla ve teslim al", type: "daily", reward: 50, district: "Kadıköy" },
    { title: "3 farklı mağazayı keşfet", desc: "Çarşıda 3 farklı sanal mağazayı ziyaret et", type: "discovery", reward: 30, district: "Kadıköy" },
    { title: "Kampanya kullan", desc: "Aktif bir kampanyayla sipariş ver", type: "daily", reward: 25, district: "Kadıköy" },
    { title: "Arkadaşını davet et", desc: "DampingVar'a bir arkadaşını davet et", type: "regional", reward: 40, district: "Kadıköy" },
    { title: "Değerlendirme bırak", desc: "Teslim aldığın siparişe puan ve yorum ver", type: "daily", reward: 20, district: "Kadıköy" },
    { title: "Sponsor görev: Kahve ikilisi", desc: "Damping Kahve'den kahve + tatlı ikilisi sipariş et", type: "sponsor", reward: 60, district: "Beşiktaş" },
    { title: "Mahalleni tanıt", desc: "Mahallendeki bir işletmeyi DampingVar'a öner", type: "regional", reward: 75, district: "Kadıköy" },
    { title: "Gel-Al siparişi dene", desc: "Bir siparişi gel-al seçeneğiyle tamamla", type: "discovery", reward: 35, district: "Kadıköy" },
  ];
  for (const t of taskDefs) {
    await db.insert(s.tasks).values({
      title: t.title,
      description: t.desc,
      type: t.type,
      districtId: districts[t.district],
      rewardPoints: t.reward,
      isActive: true,
      expiresAt: new Date(Date.now() + 7 * 24 * 3600 * 1000),
    });
  }

  // --- Puanlama kuralları ---
  const ruleDefs = [
    { key: "order_delivered", label: "Teslim edilen sipariş", points: 50 },
    { key: "task_completed", label: "Tamamlanan görev", points: 25 },
    { key: "new_member", label: "Doğrulanmış yeni üye", points: 10 },
    { key: "new_business", label: "Yeni işletme katılımı", points: 100 },
    { key: "campaign_use", label: "Kampanya kullanımı", points: 15 },
    { key: "on_time_delivery", label: "Zamanında teslimat", points: 20 },
  ];
  for (const r of ruleDefs) {
    await db.insert(s.scoringRules).values(r);
  }

  // --- Örnek değerlendirme ---
  await db.insert(s.reviews).values([
    { userId: demoUser.id, brandId: brands["damping-doner"], rating: 5, comment: "Döner tabak harikaydı, teslimat da hızlıydı." },
    { userId: demoUser.id, brandId: brands["damping-kahve"], rating: 5, comment: "Türk kahvesi tam istediğim gibi." },
  ]);

  console.log("Seed tamamlandı.");
  console.log("Demo hesaplar: demo@dampingvar.com / demo1234, isletme@dampingvar.com / isletme1234, admin@dampingvar.com / admin1234");
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
