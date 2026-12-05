import Link from "next/link";
import {
  MapPin, Trophy, Gamepad2, ListChecks, BadgePercent, ArrowRight,
  Store, Bike, Building2, Sparkles, Clock, BadgeCheck,
} from "lucide-react";
import LocationPicker from "@/components/LocationPicker";
import StoreCard from "@/components/StoreCard";
import { TaskCompleteButton, GameJoinButton } from "@/components/ActionButtons";
import { getSelectedLocation, formatDistance } from "@/lib/location";
import {
  getBrandsWithBranches, getLeaderboard, getActiveGames, getActiveTasks,
  getActiveCampaigns, getStats, getActiveOrderForUser,
} from "@/lib/data";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/db";
import { taskCompletions, gameParticipations } from "@/db/schema";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

const CATEGORY_ICONS: Record<string, string> = {
  Restoran: "🍽️",
  "Sokak Lezzeti": "🔥",
  Market: "🛒",
  Kafe: "☕",
  Tatlıcı: "🍰",
  Moda: "👕",
  Kozmetik: "💄",
};

export default async function HomePage() {
  const [location, user] = await Promise.all([getSelectedLocation(), getCurrentUser()]);
  const [brands, leaderboard, games, tasks, campaigns, stats] = await Promise.all([
    getBrandsWithBranches(location),
    getLeaderboard(),
    getActiveGames(),
    getActiveTasks(location.districtId),
    getActiveCampaigns(location.districtId),
    getStats(),
  ]);

  const activeOrder = user ? await getActiveOrderForUser(user.id) : null;

  const completedTaskIds = new Set<number>();
  const joinedGameIds = new Set<number>();
  if (user) {
    const [tc, gp] = await Promise.all([
      db.select({ taskId: taskCompletions.taskId }).from(taskCompletions).where(eq(taskCompletions.userId, user.id)),
      db.select({ gameId: gameParticipations.gameId }).from(gameParticipations).where(eq(gameParticipations.userId, user.id)),
    ]);
    tc.forEach((r) => completedTaskIds.add(r.taskId));
    gp.forEach((r) => joinedGameIds.add(r.gameId));
  }

  const topDistricts = leaderboard.slice(0, 5);
  const maxScore = topDistricts[0]?.score ?? 1;
  const myDistrictRank = location.districtId
    ? leaderboard.findIndex((r) => r.districtId === location.districtId)
    : -1;

  return (
    <div>
      {/* ============ HERO: DAMPINGVAR ÇARŞI SAHNESİ ============ */}
      <section className="relative overflow-hidden bg-night">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/carsi-cadde.jpg"
          alt="DampingVar markalı ticaret caddesi"
          className="street-img absolute inset-0 h-full w-full object-cover opacity-70"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-night/95 via-night/70 to-night/30" />
        <div className="absolute inset-0 bg-gradient-to-t from-night via-transparent to-transparent" />

        <div className="relative mx-auto max-w-7xl px-4 pb-16 pt-14 sm:px-6 lg:pt-20">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-flame px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-wider text-white">
              <Sparkles className="h-3.5 w-3.5" />
              DampingVar Dijital Çarşı
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl">
              Mahalleni keşfet,
              <br />
              <span className="text-flame">çarşıya gir.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-white/75 sm:text-lg">
              Gerçek işletmeler, sanal markalar ve kurye ağı tek çarşıda. Konumunu seç,
              yakınındaki şubelerden sipariş ver, ilçeni yarışmada zirveye taşı.
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                href="#yakinimdaki"
                className="flex items-center gap-2 rounded-full bg-flame px-6 py-3.5 text-sm font-extrabold text-white shadow-lift transition hover:bg-flame-dark"
              >
                <MapPin className="h-4 w-4" />
                Yakınımdaki mağazalar
              </Link>
              <Link
                href="/ilceler-yarisiyor"
                className="flex items-center gap-2 rounded-full bg-white/10 px-6 py-3.5 text-sm font-extrabold text-white backdrop-blur transition hover:bg-white/20"
              >
                <Trophy className="h-4 w-4 text-gold" />
                İlçeler Yarışıyor
              </Link>
            </div>

            <div className="mt-9 flex flex-wrap gap-x-8 gap-y-3 text-white/80">
              <div>
                <p className="text-2xl font-extrabold text-white">{stats.brands}</p>
                <p className="text-xs font-semibold uppercase tracking-wider">Sanal mağaza</p>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-white">{stats.branches}</p>
                <p className="text-xs font-semibold uppercase tracking-wider">Fiziksel şube</p>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-white">{stats.districts}</p>
                <p className="text-xs font-semibold uppercase tracking-wider">Bölge / ilçe</p>
              </div>
            </div>
          </div>

          {/* Konum seçici — hero içinde */}
          <div id="konum" className="mt-10 max-w-3xl">
            <LocationPicker location={location} />
          </div>
        </div>
      </section>

      {/* ============ AKTİF SİPARİŞ ============ */}
      {activeOrder && (
        <section className="mx-auto max-w-7xl px-4 pt-8 sm:px-6">
          <Link
            href="/siparislerim"
            className="flex items-center gap-4 rounded-3xl border border-flame/30 bg-flame-soft p-5 shadow-card transition hover:shadow-lift"
          >
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-flame text-white">
              <Bike className="h-6 w-6" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2 text-sm font-extrabold">
                Aktif siparişin var · #{activeOrder.orderNo}
                <span className="pulse-dot h-2 w-2 rounded-full bg-flame" />
              </p>
              <p className="mt-0.5 truncate text-sm text-ink-soft">
                Siparişin hazırlanıyor / yolda — teslimat durumunu takip et
              </p>
            </div>
            <span className="flex shrink-0 items-center gap-1 text-sm font-extrabold text-flame">
              Takip et <ArrowRight className="h-4 w-4" />
            </span>
          </Link>
        </section>
      )}

      {/* ============ ÇARŞI CADDESİ — MAĞAZA CEPHELERİ ============ */}
      <section id="carsi" className="mx-auto max-w-7xl px-4 pt-14 sm:px-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-flame">DampingVar Caddesi</p>
            <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight sm:text-3xl">Cadde üzerinde bir çarşı</h2>
            <p className="mt-1.5 max-w-xl text-sm text-ink-soft">
              Her cephe bir sanal mağaza; arkasında gerçek fiziksel şubeler ve tedarik anlaşmaları var.
            </p>
          </div>
          <Link href="#yakinimdaki" className="hidden shrink-0 items-center gap-1.5 text-sm font-extrabold text-flame sm:flex">
            Tümünü gör <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="scroll-thin -mx-4 mt-6 flex gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
          {brands.map((b) => (
            <Link
              key={b.brand.id}
              href={`/magaza/${b.brand.slug}`}
              className="group relative h-56 w-64 shrink-0 overflow-hidden rounded-3xl shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-lift sm:w-72"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={b.brand.coverImage} alt={b.brand.name} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" loading="lazy" />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/20 to-transparent" />
              <div className="absolute left-4 top-4 flex items-center gap-1.5">
                <span className="rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-extrabold text-ink">
                  {CATEGORY_ICONS[b.brand.category] ?? "🏪"} {b.brand.category}
                </span>
                {b.brand.isVerified && (
                  <span className="flex items-center gap-1 rounded-full bg-leaf px-2.5 py-1 text-[11px] font-extrabold text-white">
                    <BadgeCheck className="h-3 w-3" /> Doğrulanmış
                  </span>
                )}
              </div>
              <div className="absolute bottom-4 left-4 right-4">
                <h3 className="text-xl font-extrabold text-white">{b.brand.name}</h3>
                <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-white/85">
                  <Store className="h-3.5 w-3.5" />
                  {b.branches.length} fiziksel şube · {b.nearestBranch?.servesAddress ? "Adresine teslimat uygun" : "Bölgende şube ara"}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ============ YAKINIMDAKİ MAĞAZALAR ============ */}
      <section id="yakinimdaki" className="mx-auto max-w-7xl scroll-mt-24 px-4 pt-14 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-flame">Konum bazlı keşif</p>
            <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight sm:text-3xl">
              {location.neighborhoodName
                ? `${location.districtName} / ${location.neighborhoodName} yakınında`
                : "Yakınımdaki mağazalar"}
            </h2>
            <p className="mt-1.5 max-w-xl text-sm text-ink-soft">
              Sıralama: adresine hizmet verebilen en yakın şube → teslimat bölgesi → mesafe → sipariş durumu.
              {location.neighborhoodName == null && " Konum seçerek mesafe ve teslimat uygunluğunu görebilirsin."}
            </p>
          </div>
          {location.neighborhoodName && (
            <span className="flex items-center gap-1.5 rounded-full bg-leaf-soft px-3.5 py-2 text-xs font-extrabold text-leaf">
              <MapPin className="h-3.5 w-3.5" />
              {location.provinceName} / {location.districtName} / {location.neighborhoodName}
            </span>
          )}
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {brands.map((b) => (
            <StoreCard key={b.brand.id} data={b} />
          ))}
        </div>
      </section>

      {/* ============ İLÇELER YARIŞIYOR ============ */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6">
        <div className="overflow-hidden rounded-[2rem] bg-night text-white shadow-lift">
          <div className="grid lg:grid-cols-5">
            <div className="p-7 sm:p-10 lg:col-span-2">
              <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.18em] text-gold">
                <Trophy className="h-4 w-4" /> DampingVar İlçeler Yarışıyor
              </p>
              <h2 className="mt-3 text-3xl font-extrabold leading-tight tracking-tight">
                İlçeni temsil et.
                <br />
                Görevleri tamamla.
                <br />
                <span className="text-flame">İlçeni zirveye taşı!</span>
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-white/65">
                Puanlar yalnızca doğrulanmış ticari olaylardan oluşur: teslim edilen siparişler,
                tamamlanan görevler ve yeni üyeler. Sipariş tamamlanmadan kesin puan verilmez.
              </p>
              {myDistrictRank >= 0 && (
                <p className="mt-5 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-bold">
                  <MapPin className="h-4 w-4 text-flame" />
                  İlçen {location.districtName} şu an {myDistrictRank + 1}. sırada
                </p>
              )}
              <div className="mt-6">
                <Link
                  href="/ilceler-yarisiyor"
                  className="inline-flex items-center gap-2 rounded-full bg-flame px-6 py-3 text-sm font-extrabold text-white transition hover:bg-flame-dark"
                >
                  Yarışmaya katıl <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
              <p className="mt-5 text-[11px] leading-relaxed text-white/40">
                * Liderlik tablosu prototip verisiyle beslenmektedir; gerçek yarışmada yalnızca doğrulanmış olaylar sayılır.
              </p>
            </div>

            <div className="bg-night-soft/60 p-7 sm:p-10 lg:col-span-3">
              <div className="space-y-3">
                {topDistricts.map((row, i) => {
                  const isMine = location.districtId === row.districtId;
                  return (
                    <div
                      key={row.districtId}
                      className={`rounded-2xl border p-4 transition ${isMine ? "border-flame bg-flame/10" : "border-white/10 bg-white/5"}`}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl text-sm font-extrabold ${
                            i === 0 ? "bg-gold text-ink" : i === 1 ? "bg-white/20 text-white" : i === 2 ? "bg-amber-700/60 text-white" : "bg-white/10 text-white/70"
                          }`}
                        >
                          {i + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-extrabold">
                            {row.districtName}
                            {isMine && <span className="ml-2 rounded-full bg-flame px-2 py-0.5 text-[10px] font-extrabold text-white">İlçen</span>}
                          </p>
                          <p className="text-xs text-white/55">
                            {row.orderCount.toLocaleString("tr-TR")} teslimat · {row.memberCount.toLocaleString("tr-TR")} üye · {row.taskCount.toLocaleString("tr-TR")} görev
                          </p>
                        </div>
                        <p className="shrink-0 text-lg font-extrabold text-gold">{row.score.toLocaleString("tr-TR")}</p>
                      </div>
                      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
                        <div
                          className="grow-bar h-full rounded-full bg-gradient-to-r from-flame to-gold"
                          style={{ width: `${Math.max(4, (row.score / maxScore) * 100)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============ OYUN VE GÖREV PANOSU ============ */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-2">
          {/* Oyunlar */}
          <div>
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight">
                <Gamepad2 className="h-6 w-6 text-flame" /> Aktif oyunlar
              </h2>
              <Link href="/oyunlar" className="flex items-center gap-1 text-sm font-extrabold text-flame">
                Tümü <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="mt-5 space-y-3">
              {games.slice(0, 3).map((g) => (
                <div key={g.id} className="flex items-center gap-4 rounded-3xl border border-line bg-white p-4 shadow-card">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={g.image} alt={g.name} className="h-16 w-16 shrink-0 rounded-2xl object-cover" loading="lazy" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-extrabold">{g.name}</p>
                    <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-ink-soft">{g.description}</p>
                  </div>
                  <GameJoinButton gameId={g.id} rewardPoints={g.rewardPoints} joined={joinedGameIds.has(g.id)} />
                </div>
              ))}
            </div>
          </div>

          {/* Görevler */}
          <div>
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight">
                <ListChecks className="h-6 w-6 text-flame" /> Günlük görevler
              </h2>
              <Link href="/gorevler" className="flex items-center gap-1 text-sm font-extrabold text-flame">
                Tümü <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="mt-5 space-y-3">
              {tasks.slice(0, 4).map(({ task }) => (
                <div key={task.id} className="flex items-center gap-4 rounded-3xl border border-line bg-white p-4 shadow-card">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-flame-soft text-flame">
                    <Sparkles className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-extrabold">{task.title}</p>
                    <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-ink-soft">{task.description}</p>
                  </div>
                  <TaskCompleteButton taskId={task.id} rewardPoints={task.rewardPoints} completed={completedTaskIds.has(task.id)} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ============ KAMPANYALAR ============ */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-flame">Bölgenin kampanyaları</p>
            <h2 className="mt-1.5 flex items-center gap-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
              <BadgePercent className="h-6 w-6 text-flame" /> Aktif kampanyalar
            </h2>
          </div>
          <Link href="/kampanyalar" className="flex items-center gap-1.5 text-sm font-extrabold text-flame">
            Tümü <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="scroll-thin -mx-4 mt-6 flex gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
          {campaigns.map(({ campaign, brand }) => (
            <Link
              key={campaign.id}
              href={`/magaza/${brand.slug}`}
              className="group relative h-44 w-80 shrink-0 overflow-hidden rounded-3xl shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-lift"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={campaign.image} alt={campaign.title} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" loading="lazy" />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/25 to-transparent" />
              <div className="absolute bottom-4 left-4 right-4">
                <span className="rounded-full bg-flame px-2.5 py-1 text-[11px] font-extrabold text-white">
                  {campaign.discountType === "percent" ? `%${campaign.discountValue}` : campaign.discountType === "free_delivery" ? "Ücretsiz teslimat" : `${campaign.discountValue} ₺`}
                </span>
                <h3 className="mt-2 text-base font-extrabold text-white">{campaign.title}</h3>
                <p className="text-xs font-semibold text-white/80">{brand.name} · {campaign.description}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ============ NASIL ÇALIŞIR + İŞLETME CTA ============ */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6">
        <div className="grid gap-5 lg:grid-cols-3">
          <div className="rounded-3xl border border-line bg-white p-7 shadow-card">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-flame-soft text-flame"><MapPin className="h-6 w-6" /></span>
            <h3 className="mt-4 text-lg font-extrabold">1. Konumunu seç</h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              İl, ilçe ve mahalleni seç ya da konumunu kullan. Çarşı, kampanyalar ve yarışmalar bölgene göre güncellenir.
            </p>
          </div>
          <div className="rounded-3xl border border-line bg-white p-7 shadow-card">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-flame-soft text-flame"><Store className="h-6 w-6" /></span>
            <h3 className="mt-4 text-lg font-extrabold">2. Şubeni gör, sipariş ver</h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              Siparişin, adresine hizmet verebilen gerçek fiziksel şubeye yönlendirilir. Hangi işletmenin hazırladığı açıkça gösterilir.
            </p>
          </div>
          <div className="rounded-3xl border border-line bg-white p-7 shadow-card">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-flame-soft text-flame"><Bike className="h-6 w-6" /></span>
            <h3 className="mt-4 text-lg font-extrabold">3. Kurye teslim etsin</h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              Siparişten teslimata kadar her adım takip edilir. Teslim edilen her sipariş ilçene puan kazandırır.
            </p>
          </div>
        </div>

        <div className="mt-5 overflow-hidden rounded-[2rem] bg-gradient-to-br from-flame to-flame-dark p-8 text-white shadow-lift sm:p-12">
          <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <h2 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
                <Building2 className="h-7 w-7" />
                İşletmeni DampingVar Çarşısına taşı
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-white/85 sm:text-base">
                Daha fazla müşteriye ulaş, kampanyalarını yayınla ve dijitalde büyü.
                Sanal markana bağlan, fiziksel şubelerini tedarikçi olarak tanımla, kurye ağıyla teslim et.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/isletme" className="rounded-full bg-white px-6 py-3.5 text-sm font-extrabold text-flame-dark transition hover:bg-cream">
                İşletme paneli
              </Link>
              <Link href="/giris" className="flex items-center gap-2 rounded-full bg-ink/25 px-6 py-3.5 text-sm font-extrabold text-white backdrop-blur transition hover:bg-ink/40">
                <Clock className="h-4 w-4" /> Hemen başla
              </Link>
            </div>
          </div>
        </div>

        {/* Mesafe şeffaflık notu */}
        <p className="mt-6 flex items-start gap-2 text-xs leading-relaxed text-ink-soft">
          <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-leaf" />
          Mesafe ve teslimat süreleri şube ve mahalle koordinatlarından hesaplanır. Veri bulunamadığında tahmini değer uydurulmaz;
          teslimat kapsamı dışında kalan şubeler siparişe açık gibi gösterilmez.
          {location.neighborhoodName && location.lat != null && (
            <span className="font-semibold">Konum: {location.neighborhoodName} ({location.lat.toFixed(4)}, {location.lng?.toFixed(4)})</span>
          )}
        </p>
      </section>
    </div>
  );
}
