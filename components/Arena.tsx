import Link from "next/link";
import { Badge } from "@/components/ds";
import type { GameItem, LeaderRow, TaskItem } from "@/lib/gamification";

/** Ana sayfa: oyun ↔ görev ↔ sipariş ↔ hakediş ilişkisini canlı veriyle anlatan bölüm. */
const STEPS: [string, string, string][] = [
  ["Keşfet", "Mağazaları gez", "#kategoriler"],
  ["Oyuna katıl", "Oyun puanı kazan", "/oyunlar"],
  ["Görev yap", "Görev puanı kazan", "/gorevler"],
  ["Sipariş ver", "İşletmeden sipariş ver", "/kampanyalar"],
  ["Teslimi takip et", "İşletme tamamlayınca puan işlenir", "/kazanclarim"],
];

export default function Arena({ tasks, games, leaders }: { tasks: TaskItem[]; games: GameItem[]; leaders: LeaderRow[] }) {
  const openTasks = tasks.filter((t) => t.status === null).slice(0, 3);
  return (
    <section id="oyun-gorev" className="mx-auto max-w-[1280px] scroll-mt-28 px-4 py-12 sm:px-6">
      <h2 className="font-display text-[1.7rem] font-extrabold tracking-[-0.03em]">Oyna, görev yap, sipariş ver</h2>
      <p className="mt-2 max-w-[62ch] text-[0.95rem] text-muted">
        Oyun ve görevler puan verir. Nakit iade ise yalnızca işletmenin tamamladığı siparişten doğar ve ayrıca onaylanır; ikisi karışmaz.
      </p>

      <ol className="no-scrollbar mt-6 flex gap-3 overflow-x-auto pb-1">
        {STEPS.map(([title, desc, href], i) => (
          <li key={title} className="shrink-0">
            <Link href={href} className="card hover-lift flex h-full w-[190px] flex-col gap-1 p-4">
              <span className="tabular text-[0.72rem] font-semibold text-accent">{i + 1}. adım</span>
              <span className="font-display text-[1rem] font-bold">{title}</span>
              <span className="text-[0.78rem] text-muted">{desc}</span>
            </Link>
          </li>
        ))}
      </ol>

      <div className="mt-8 grid gap-5 lg:grid-cols-3">
        <div className="card p-5">
          <div className="flex items-center justify-between"><h3 className="font-display text-[1.05rem] font-bold">Görev panosu</h3><Link href="/gorevler" className="text-[0.8rem] font-semibold text-accent">Tümü</Link></div>
          {openTasks.length === 0 ? <p className="mt-3 text-[0.86rem] text-muted">Şu an açık görev yok.</p> : (
            <ul className="mt-3 grid gap-2">{openTasks.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-2 text-[0.88rem]"><span className="truncate">{t.title}</span><Badge tone="positive">+{t.rewardPoints}</Badge></li>
            ))}</ul>
          )}
        </div>
        <div className="card p-5">
          <div className="flex items-center justify-between"><h3 className="font-display text-[1.05rem] font-bold">Canlı oyunlar</h3><Link href="/oyunlar" className="text-[0.8rem] font-semibold text-accent">Tümü</Link></div>
          {games.length === 0 ? <p className="mt-3 text-[0.86rem] text-muted">Şu an açık oyun yok.</p> : (
            <ul className="mt-3 grid gap-2">{games.slice(0, 3).map((g) => (
              <li key={g.id} className="flex items-center justify-between gap-2 text-[0.88rem]"><span className="truncate">{g.name}</span><Badge tone={g.joined ? "neutral" : "positive"}>{g.joined ? "Katıldın" : `+${g.rewardPoints}`}</Badge></li>
            ))}</ul>
          )}
        </div>
        <div className="card p-5">
          <div className="flex items-center justify-between"><h3 className="font-display text-[1.05rem] font-bold">İlçeler yarışıyor</h3><Link href="/ilceler-yarisiyor" className="text-[0.8rem] font-semibold text-accent">Sıralama</Link></div>
          {leaders.length === 0 ? <p className="mt-3 text-[0.86rem] text-muted">Aktif yarışma yok.</p> : (
            <ol className="mt-3 grid gap-2">{leaders.slice(0, 5).map((r, i) => (
              <li key={r.district} className="flex items-center justify-between gap-2 text-[0.88rem]"><span><span className="tabular mr-2 text-muted">{i + 1}</span>{r.district}</span><span className="tabular font-semibold">{r.score}</span></li>
            ))}</ol>
          )}
        </div>
      </div>
    </section>
  );
}
