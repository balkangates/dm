import type { Metadata } from "next";
import { PublicShell } from "@/components/Shell";
import { Badge, Card, Notice, SectionHead } from "@/components/ds";
import ClaimButton from "@/components/ClaimButton";
import { listTasks, shellProps, TASK_TYPE_LABEL, VERIFY_LABEL } from "@/lib/gamification";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Görev panosu" };

export default async function TasksPage() {
  const { user, session, locale } = await shellProps();
  const tasks = await listTasks(user?.id ?? null, user?.district ?? null);
  return (
    <PublicShell user={session} lang={locale.lang} currency={locale.currency} country={locale.country}>
      <main className="mx-auto max-w-[1000px] px-4 py-10 sm:px-6">
        <SectionHead title="Görev panosu" desc="Görevi tamamla, puan kazan. Puan, para değildir; nakit iade ayrı ve onaylıdır." />
        {tasks.length === 0 ? (
          <Notice tone="info" title="Şu an açık görev yok">Yeni görevler yayınlandığında burada görünür.</Notice>
        ) : (
          <div className="grid gap-3">
            {tasks.map((t) => (
              <Card key={t.id}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 font-display text-[1.05rem] font-bold">
                      {t.title} <Badge tone="neutral">{TASK_TYPE_LABEL[t.type] ?? t.type}</Badge>
                      {t.district ? <Badge tone="info">{t.district}</Badge> : null}
                    </p>
                    {t.description ? <p className="mt-1 text-[0.88rem] text-muted">{t.description}</p> : null}
                    <p className="mt-1 text-[0.78rem] text-muted">{VERIFY_LABEL[t.verifyKind]} · <span className="tabular">+{t.rewardPoints}</span> puan</p>
                  </div>
                  {t.status === "PENDING" ? <Badge tone="warning">Onay bekliyor</Badge>
                    : t.status === "REJECTED" ? <Badge tone="danger">Reddedildi</Badge>
                    : <ClaimButton url={`/api/tasks/${t.id}/complete`} label={t.verifyKind === "MANUAL" ? "Gönder" : "Tamamla"} doneLabel="Tamamlandı" done={t.status === "APPROVED"} loggedIn={!!user} />}
                </div>
              </Card>
            ))}
          </div>
        )}
      </main>
    </PublicShell>
  );
}
