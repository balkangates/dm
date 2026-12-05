import type { Metadata } from "next";
import { PublicShell } from "@/components/Shell";
import { Badge, Card, Notice, SectionHead } from "@/components/ds";
import ClaimButton from "@/components/ClaimButton";
import { listGames, shellProps } from "@/lib/gamification";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Oyun ve yarışma merkezi" };

export default async function GamesPage() {
  const { user, session, locale } = await shellProps();
  const games = await listGames(user?.id ?? null);
  return (
    <PublicShell user={session} lang={locale.lang} currency={locale.currency} country={locale.country}>
      <main className="mx-auto max-w-[1000px] px-4 py-10 sm:px-6">
        <SectionHead title="Oyun ve yarışma merkezi" desc="Her oyuna bir kez katılırsın. Kazanılan puan hakediş değil, oyun puanıdır." />
        {games.length === 0 ? (
          <Notice tone="info" title="Şu an açık oyun yok">Yeni oyunlar yayınlandığında burada görünür.</Notice>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {games.map((g) => (
              <Card key={g.id}>
                <p className="flex items-center gap-2 font-display text-[1.05rem] font-bold">{g.name}{g.district ? <Badge tone="info">{g.district}</Badge> : null}</p>
                {g.description ? <p className="mt-1 text-[0.88rem] text-muted">{g.description}</p> : null}
                <div className="mt-3 flex items-center justify-between">
                  <span className="tabular text-[0.82rem] text-muted">+{g.rewardPoints} puan</span>
                  <ClaimButton url={`/api/games/${g.id}/join`} label="Katıl" doneLabel="Katıldın" done={g.joined} loggedIn={!!user} />
                </div>
              </Card>
            ))}
          </div>
        )}
      </main>
    </PublicShell>
  );
}
