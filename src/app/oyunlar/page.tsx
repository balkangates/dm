import Link from "next/link";
import { Gamepad2, MapPin, Trophy, ArrowRight } from "lucide-react";
import { getActiveGames } from "@/lib/data";
import { getSelectedLocation } from "@/lib/location";
import { getCurrentUser } from "@/lib/auth";
import { GameJoinButton } from "@/components/ActionButtons";
import { db } from "@/db";
import { gameParticipations } from "@/db/schema";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export default async function GamesPage() {
  const [games, location, user] = await Promise.all([getActiveGames(), getSelectedLocation(), getCurrentUser()]);
  const joined = new Set<number>();
  if (user) {
    const rows = await db.select({ gameId: gameParticipations.gameId }).from(gameParticipations).where(eq(gameParticipations.userId, user.id));
    rows.forEach((r) => joined.add(r.gameId));
  }

  return (
    <div className="mx-auto max-w-7xl px-4 pb-4 pt-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.18em] text-flame">
            <Gamepad2 className="h-4 w-4" /> Oyun merkezi
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">Bölgenin oyunları</h1>
          <p className="mt-2 max-w-xl text-sm text-ink-soft">
            Oyunlar bölge seçimiyle ilişkilidir. {location.districtName ? `${location.districtName} kullanıcısı olarak kendi bölgenin yarışmalarına katılabilirsin.` : "İlçeni seçerek bölgesel oyunlara katılabilirsin."}
          </p>
        </div>
        {location.districtName && (
          <span className="flex items-center gap-1.5 rounded-full bg-leaf-soft px-3.5 py-2 text-xs font-extrabold text-leaf">
            <MapPin className="h-3.5 w-3.5" /> {location.provinceName} / {location.districtName}
          </span>
        )}
      </div>

      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {games.map((g) => (
          <div key={g.id} className="group overflow-hidden rounded-3xl border border-line bg-white shadow-card transition hover:-translate-y-1 hover:shadow-lift">
            <div className="relative h-44 overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={g.image} alt={g.name} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" loading="lazy" />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-transparent to-transparent" />
              <span className="absolute left-3 top-3 flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-extrabold text-ink">
                <Trophy className="h-3 w-3 text-gold" /> +{g.rewardPoints} puan
              </span>
              <h2 className="absolute bottom-3 left-4 text-xl font-extrabold text-white">{g.name}</h2>
            </div>
            <div className="p-5">
              <p className="text-sm leading-relaxed text-ink-soft">{g.description}</p>
              <div className="mt-4 flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-ink-soft">
                  {g.districtId ? "Bölgesel oyun" : "Genel oyun"}
                </span>
                <GameJoinButton gameId={g.id} rewardPoints={g.rewardPoints} joined={joined.has(g.id)} />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-10 flex flex-col items-center gap-3 rounded-[2rem] bg-night p-8 text-center text-white sm:p-10">
        <h2 className="text-2xl font-extrabold tracking-tight">İlçeni temsil et. Görevleri tamamla. Alışveriş yap.</h2>
        <p className="max-w-xl text-sm text-white/65">
          Oyunlar gerçek ticari faaliyetlerle ilişkilidir: sipariş ver, görev tamamla, ilçene puan kazandır.
        </p>
        <Link href="/gorevler" className="mt-2 flex items-center gap-2 rounded-full bg-flame px-6 py-3 text-sm font-extrabold text-white transition hover:bg-flame-dark">
          Görevlere git <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}
