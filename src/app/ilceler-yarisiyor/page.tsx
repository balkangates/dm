import Link from "next/link";
import { Trophy, MapPin, Clock, Gift, Users, PackageCheck, ListChecks, ArrowRight, ShieldCheck } from "lucide-react";
import { getLeaderboard, getCouriersByDistrict } from "@/lib/data";
import { getSelectedLocation } from "@/lib/location";

export const dynamic = "force-dynamic";

export default async function DistrictCompetitionPage() {
  const [leaderboard, location] = await Promise.all([getLeaderboard(), getSelectedLocation()]);
  const couriers = await getCouriersByDistrict(location.districtId);
  const maxScore = leaderboard[0]?.score ?? 1;
  const myRow = location.districtId ? leaderboard.find((r) => r.districtId === location.districtId) : null;
  const myRank = myRow ? leaderboard.findIndex((r) => r.districtId === location.districtId) + 1 : null;

  return (
    <div className="mx-auto max-w-7xl px-4 pb-4 pt-8 sm:px-6">
      {/* Başlık */}
      <div className="overflow-hidden rounded-[2rem] bg-night p-8 text-white shadow-lift sm:p-12">
        <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.18em] text-gold">
          <Trophy className="h-4 w-4" /> DampingVar İlçeler Yarışıyor
        </p>
        <h1 className="mt-3 max-w-2xl text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
          İlçeni temsil et. Görevleri tamamla. Alışveriş yap. <span className="text-flame">İlçeni zirveye taşı!</span>
        </h1>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-white/70 sm:text-base">
          Her ilçenin kendi bölgesel çarşısı, mağazaları, oyunları ve yarışma puanı var.
          Puanlar yalnızca doğrulanmış ticari olaylardan oluşur: teslim edilen siparişler,
          tamamlanan görevler, yeni üyeler ve başarılı teslimat performansı.
        </p>
        {myRow && (
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <span className="flex items-center gap-2 rounded-full bg-flame px-4 py-2 text-sm font-extrabold">
              <MapPin className="h-4 w-4" /> {myRow.districtName} · {myRank}. sıra · {myRow.score.toLocaleString("tr-TR")} puan
            </span>
            {myRow.endsAt && (
              <span className="flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-bold">
                <Clock className="h-4 w-4 text-gold" />
                Yarışma bitişi: {new Date(myRow.endsAt).toLocaleString("tr-TR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}
              </span>
            )}
          </div>
        )}
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        {/* Liderlik tablosu */}
        <div className="lg:col-span-2">
          <h2 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight">
            <Trophy className="h-6 w-6 text-flame" /> İlçe liderlik tablosu
          </h2>
          <p className="mt-1.5 flex items-center gap-1.5 text-xs text-ink-soft">
            <ShieldCheck className="h-4 w-4 text-leaf" />
            Yalnızca doğrulanmış oyun ve ticaret verileri. Prototip verisiyle beslenmektedir.
          </p>

          <div className="mt-5 space-y-3">
            {leaderboard.map((row, i) => {
              const isMine = location.districtId === row.districtId;
              return (
                <div
                  key={row.districtId}
                  className={`rounded-3xl border p-5 shadow-card transition ${isMine ? "border-flame bg-flame-soft/60" : "border-line bg-white"}`}
                >
                  <div className="flex items-center gap-4">
                    <span
                      className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-lg font-extrabold ${
                        i === 0 ? "bg-gold text-ink" : i === 1 ? "bg-ink text-white" : i === 2 ? "bg-amber-700 text-white" : "bg-cream text-ink-soft"
                      }`}
                    >
                      {i + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-2 text-base font-extrabold">
                        {row.districtName}
                        <span className="text-xs font-semibold text-ink-soft">{row.provinceName}</span>
                        {isMine && <span className="rounded-full bg-flame px-2.5 py-0.5 text-[10px] font-extrabold text-white">İlçen</span>}
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-soft">
                        <span className="flex items-center gap-1"><PackageCheck className="h-3.5 w-3.5" /> {row.orderCount.toLocaleString("tr-TR")} teslimat</span>
                        <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5" /> {row.memberCount.toLocaleString("tr-TR")} üye</span>
                        <span className="flex items-center gap-1"><ListChecks className="h-3.5 w-3.5" /> {row.taskCount.toLocaleString("tr-TR")} görev</span>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-2xl font-extrabold text-flame">{row.score.toLocaleString("tr-TR")}</p>
                      <p className="text-[11px] font-semibold text-ink-soft">puan</p>
                    </div>
                  </div>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-cream">
                    <div
                      className="grow-bar h-full rounded-full bg-gradient-to-r from-flame to-gold"
                      style={{ width: `${Math.max(4, (row.score / maxScore) * 100)}%` }}
                    />
                  </div>
                  {row.competitionTitle && (
                    <p className="mt-2.5 flex items-center gap-1.5 text-xs font-semibold text-ink-soft">
                      <Gift className="h-3.5 w-3.5 text-flame" /> {row.competitionTitle}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Yan panel */}
        <aside className="space-y-5">
          <div className="rounded-3xl border border-line bg-white p-6 shadow-card">
            <h3 className="text-base font-extrabold">Puan nasıl oluşur?</h3>
            <ul className="mt-3 space-y-2.5 text-sm text-ink-soft">
              <li className="flex justify-between gap-2"><span>Teslim edilen sipariş</span><strong className="text-ink">+50</strong></li>
              <li className="flex justify-between gap-2"><span>Tamamlanan görev</span><strong className="text-ink">+25</strong></li>
              <li className="flex justify-between gap-2"><span>Doğrulanmış yeni üye</span><strong className="text-ink">+10</strong></li>
              <li className="flex justify-between gap-2"><span>Yeni işletme katılımı</span><strong className="text-ink">+100</strong></li>
              <li className="flex justify-between gap-2"><span>Kampanya kullanımı</span><strong className="text-ink">+15</strong></li>
              <li className="flex justify-between gap-2"><span>Zamanında teslimat</span><strong className="text-ink">+20</strong></li>
            </ul>
            <p className="mt-4 rounded-2xl bg-cream p-3 text-xs leading-relaxed text-ink-soft">
              Sipariş tamamlanmadan kesin ticari puan verilmez. İptal/iade edilen siparişler puandan düşülebilir;
              sahte üyelik ve yapay sipariş engellenir. Aynı işlem birden fazla kez puan oluşturmaz.
            </p>
          </div>

          <div className="rounded-3xl border border-line bg-white p-6 shadow-card">
            <h3 className="text-base font-extrabold">Bölgesel kurye performansı</h3>
            <p className="mt-1.5 text-xs text-ink-soft">
              Kurye yarışması güvenli ve kaliteli teslimatı ödüllendirir; hız uğruna güvenlik ihlali teşvik edilmez.
            </p>
            <div className="mt-4 space-y-3">
              {couriers.slice(0, 4).map(({ courier }) => (
                <div key={courier.id} className="flex items-center gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-flame-soft text-sm font-extrabold text-flame">
                    {courier.name.charAt(0)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold">{courier.name}</p>
                    <p className="text-xs text-ink-soft">{courier.completedDeliveries} teslimat · %{courier.onTimeRate} zamanında</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-leaf-soft px-2.5 py-1 text-[11px] font-extrabold text-leaf">
                    {courier.rating}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <Link
            href="/gorevler"
            className="flex items-center justify-center gap-2 rounded-full bg-flame px-5 py-3.5 text-sm font-extrabold text-white transition hover:bg-flame-dark"
          >
            Görevlerle puan topla <ArrowRight className="h-4 w-4" />
          </Link>
        </aside>
      </div>
    </div>
  );
}
