import Link from "next/link";
import { Wallet, Gamepad2, ListChecks, PackageCheck, Users, Clock, CheckCircle2, Banknote, Trophy } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/db";
import { earnings, taskCompletions, gameParticipations } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { formatPrice } from "@/lib/location";

export const dynamic = "force-dynamic";

const TYPE_META: Record<string, { label: string; icon: typeof Gamepad2; className: string }> = {
  game: { label: "Oyun ödülü", icon: Gamepad2, className: "bg-flame-soft text-flame" },
  task: { label: "Görev ödülü", icon: ListChecks, className: "bg-leaf-soft text-leaf" },
  order_cashback: { label: "Sipariş iadesi", icon: PackageCheck, className: "bg-sky-100 text-sky-700" },
  referral: { label: "Davet kazancı", icon: Users, className: "bg-amber-100 text-amber-700" },
};

const STATUS_META: Record<string, { label: string; className: string }> = {
  pending: { label: "Bekleyen", className: "bg-amber-100 text-amber-700" },
  approved: { label: "Onaylanan", className: "bg-leaf-soft text-leaf" },
  paid: { label: "Ödenen", className: "bg-ink text-white" },
  rejected: { label: "Reddedilen", className: "bg-red-100 text-red-600" },
};

export default async function EarningsPage() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
        <Wallet className="h-16 w-16 text-line" />
        <h1 className="mt-5 text-2xl font-extrabold">Giriş gerekli</h1>
        <p className="mt-2 text-sm text-ink-soft">Kazançlarını görmek için giriş yapmalısın.</p>
        <Link href="/giris" className="mt-6 rounded-full bg-flame px-6 py-3 text-sm font-extrabold text-white transition hover:bg-flame-dark">
          Giriş yap
        </Link>
      </div>
    );
  }

  const rows = await db
    .select()
    .from(earnings)
    .where(eq(earnings.userId, user.id))
    .orderBy(desc(earnings.createdAt));

  const [tc, gp] = await Promise.all([
    db.select({ id: taskCompletions.id }).from(taskCompletions).where(eq(taskCompletions.userId, user.id)),
    db.select({ id: gameParticipations.id }).from(gameParticipations).where(eq(gameParticipations.userId, user.id)),
  ]);

  const pending = rows.filter((r) => r.status === "pending");
  const approved = rows.filter((r) => r.status === "approved");
  const paid = rows.filter((r) => r.status === "paid");
  const pendingAmount = pending.reduce((a, r) => a + parseFloat(r.amount), 0);
  const approvedAmount = approved.reduce((a, r) => a + parseFloat(r.amount), 0);
  const paidAmount = paid.reduce((a, r) => a + parseFloat(r.amount), 0);

  return (
    <div className="mx-auto max-w-5xl px-4 pb-4 pt-8 sm:px-6">
      <h1 className="flex items-center gap-2 text-3xl font-extrabold tracking-tight">
        <Wallet className="h-7 w-7 text-flame" /> Kazançlarım
      </h1>
      <p className="mt-2 text-sm text-ink-soft">
        Oyun puanı, görev ödülü ve hakedişler birbirinden ayrı takip edilir. Gerçek sipariş teslim edilmeden
        sipariş kaynaklı hakediş kesinleşmez.
      </p>

      {/* Özet kartları */}
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-3xl bg-night p-6 text-white shadow-lift">
          <Trophy className="h-6 w-6 text-gold" />
          <p className="mt-3 text-3xl font-extrabold">{user.gamePoints.toLocaleString("tr-TR")}</p>
          <p className="text-xs font-semibold text-white/60">Oyun puanı (kişisel)</p>
        </div>
        <div className="rounded-3xl border border-line bg-white p-6 shadow-card">
          <Clock className="h-6 w-6 text-amber-600" />
          <p className="mt-3 text-3xl font-extrabold">{formatPrice(pendingAmount)}</p>
          <p className="text-xs font-semibold text-ink-soft">Bekleyen hakediş ({pending.length})</p>
        </div>
        <div className="rounded-3xl border border-line bg-white p-6 shadow-card">
          <CheckCircle2 className="h-6 w-6 text-leaf" />
          <p className="mt-3 text-3xl font-extrabold">{formatPrice(approvedAmount)}</p>
          <p className="text-xs font-semibold text-ink-soft">Onaylanan hakediş ({approved.length})</p>
        </div>
        <div className="rounded-3xl border border-line bg-white p-6 shadow-card">
          <Banknote className="h-6 w-6 text-ink" />
          <p className="mt-3 text-3xl font-extrabold">{formatPrice(paidAmount)}</p>
          <p className="text-xs font-semibold text-ink-soft">Ödenen hakediş ({paid.length})</p>
        </div>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-line bg-white p-4 text-center shadow-card">
          <p className="text-2xl font-extrabold">{tc.length}</p>
          <p className="text-xs font-semibold text-ink-soft">Tamamlanan görev</p>
        </div>
        <div className="rounded-2xl border border-line bg-white p-4 text-center shadow-card">
          <p className="text-2xl font-extrabold">{gp.length}</p>
          <p className="text-xs font-semibold text-ink-soft">Katılınan oyun</p>
        </div>
        <div className="rounded-2xl border border-line bg-white p-4 text-center shadow-card">
          <p className="text-2xl font-extrabold">{rows.length}</p>
          <p className="text-xs font-semibold text-ink-soft">Toplam hakediş kaydı</p>
        </div>
      </div>

      {/* Hakediş listesi */}
      <h2 className="mt-10 text-xl font-extrabold tracking-tight">Hakediş geçmişi</h2>
      <div className="mt-4 space-y-3">
        {rows.map((r) => {
          const meta = TYPE_META[r.type] ?? TYPE_META.task;
          const status = STATUS_META[r.status] ?? STATUS_META.pending;
          const Icon = meta.icon;
          return (
            <div key={r.id} className="flex items-center gap-4 rounded-3xl border border-line bg-white p-4 shadow-card">
              <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl ${meta.className}`}>
                <Icon className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-extrabold">{r.description}</p>
                <p className="text-xs text-ink-soft">
                  {meta.label} · {new Date(r.createdAt).toLocaleString("tr-TR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-sm font-extrabold text-flame">
                  {parseFloat(r.amount) > 0 ? formatPrice(r.amount) : ""}
                  {r.points > 0 ? ` +${r.points} puan` : ""}
                </p>
                <span className={`mt-1 inline-block rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${status.className}`}>
                  {status.label}
                </span>
              </div>
            </div>
          );
        })}
        {rows.length === 0 && (
          <p className="rounded-3xl bg-cream p-8 text-center text-sm text-ink-soft">
            Henüz hakedişin yok. Görev tamamla veya sipariş vererek kazanmaya başla.
          </p>
        )}
      </div>
    </div>
  );
}
