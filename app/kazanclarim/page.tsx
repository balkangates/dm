import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PublicShell } from "@/components/Shell";
import { Badge, Card, Notice, SectionHead } from "@/components/ds";
import { getEarnings, shellProps } from "@/lib/gamification";
import { money, type Currency } from "@/lib/money";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Kazançlarım" };
const ST: Record<string, [string, "warning" | "positive" | "info" | "danger"]> = {
  PENDING: ["Onay bekliyor", "warning"], APPROVED: ["Onaylandı", "positive"], PAID: ["Ödendi", "info"], REJECTED: ["Reddedildi", "danger"],
};

export default async function EarningsPage() {
  const { user, session, locale } = await shellProps();
  if (!user) redirect("/giris?next=/kazanclarim");
  const e = await getEarnings(user.id);
  const cur = (locale.currency ?? "TRY") as Currency;
  return (
    <PublicShell user={session} lang={locale.lang} currency={locale.currency} country={locale.country}>
      <main className="mx-auto max-w-[900px] px-4 py-10 sm:px-6">
        <SectionHead title="Kazançlarım" desc="Oyun puanı ile nakit iade ayrı sistemlerdir; birbirine dönüşmez." />
        <div className="grid gap-3 sm:grid-cols-2">
          <Card><p className="text-[0.8rem] text-muted">Oyun puanı (oyun, görev, sipariş)</p><p className="tabular mt-1 text-[2rem] font-semibold">{e.points}</p></Card>
          <Card>
            <p className="text-[0.8rem] text-muted">Nakit iade</p>
            <p className="tabular mt-1 text-[0.95rem]">Onay bekleyen: {money(e.cashPending, cur, locale.lang)}</p>
            <p className="tabular text-[0.95rem]">Onaylanan: {money(e.cashApproved, cur, locale.lang)}</p>
            <p className="tabular text-[0.95rem]">Ödenen: {money(e.cashPaid, cur, locale.lang)}</p>
          </Card>
        </div>
        <Notice tone="info" title="Finansal sınır" className="mt-4">Nakit iade yalnızca tamamlanan siparişten doğar ve yönetici onayıyla ödenir. Puan para değildir.</Notice>
        <h2 className="mt-8 font-display text-lg font-bold">Hareketler</h2>
        {e.rows.length === 0 ? <p className="mt-2 text-[0.9rem] text-muted">Henüz hareket yok. Bir göreve ya da oyuna katıl.</p> : (
          <ul className="mt-3 grid gap-2">
            {e.rows.map((r) => (
              <li key={r.id} className="card flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0"><p className="truncate text-[0.92rem] font-semibold">{r.description}</p><p className="text-[0.74rem] text-muted">{new Date(r.createdAt).toLocaleDateString("tr-TR")} · {r.kind === "CASH" ? "Nakit" : "Puan"}</p></div>
                <div className="flex items-center gap-3"><Badge tone={ST[r.status]?.[1] ?? "neutral"}>{ST[r.status]?.[0] ?? r.status}</Badge><span className="tabular font-semibold">{r.kind === "CASH" ? money(r.amountCents, cur, locale.lang) : `+${r.points}`}</span></div>
              </li>
            ))}
          </ul>
        )}
      </main>
    </PublicShell>
  );
}
