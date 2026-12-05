import type { Metadata } from "next";
import { PublicShell } from "@/components/Shell";
import { Notice, SectionHead } from "@/components/ds";
import { getLeaderboard, shellProps } from "@/lib/gamification";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "İlçeler yarışıyor" };

export default async function LeaderboardPage() {
  const { session, locale } = await shellProps();
  const rows = await getLeaderboard(50);
  return (
    <PublicShell user={session} lang={locale.lang} currency={locale.currency} country={locale.country}>
      <main className="mx-auto max-w-[900px] px-4 py-10 sm:px-6">
        <SectionHead title="İlçeler yarışıyor" desc="Puan yalnızca işletmenin tamamlandı olarak işaretlediği siparişlerden ve doğrulanan görevlerden gelir." />
        {rows.length === 0 ? (
          <Notice tone="info" title="Aktif yarışma yok">Bir yarışma başladığında ilçe sıralaması burada görünür.</Notice>
        ) : (
          <ol className="grid gap-2">
            {rows.map((r, i) => (
              <li key={r.district} className="card flex items-center gap-4 px-4 py-3">
                <span className="tabular w-7 text-center text-[1.1rem] font-bold text-accent">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-display text-[1rem] font-bold">{r.district}</p>
                  <p className="text-[0.76rem] text-muted"><span className="tabular">{r.orderCount}</span> sipariş · <span className="tabular">{r.taskCount}</span> görev · <span className="tabular">{r.memberCount}</span> üye</p>
                </div>
                <span className="tabular text-[1.2rem] font-semibold">{r.score}</span>
              </li>
            ))}
          </ol>
        )}
      </main>
    </PublicShell>
  );
}
