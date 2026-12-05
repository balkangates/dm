import { ListChecks, Sparkles, MapPin, Clock } from "lucide-react";
import { getActiveTasks } from "@/lib/data";
import { getSelectedLocation } from "@/lib/location";
import { getCurrentUser } from "@/lib/auth";
import { TaskCompleteButton } from "@/components/ActionButtons";
import { db } from "@/db";
import { taskCompletions } from "@/db/schema";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

const TYPE_LABELS: Record<string, { label: string; className: string }> = {
  daily: { label: "Günlük", className: "bg-flame-soft text-flame" },
  regional: { label: "Bölgesel", className: "bg-leaf-soft text-leaf" },
  sponsor: { label: "Sponsor", className: "bg-amber-100 text-amber-700" },
  discovery: { label: "Keşif", className: "bg-sky-100 text-sky-700" },
};

export default async function TasksPage() {
  const [location, user] = await Promise.all([getSelectedLocation(), getCurrentUser()]);
  const tasks = await getActiveTasks(location.districtId);

  const completed = new Set<number>();
  if (user) {
    const rows = await db.select({ taskId: taskCompletions.taskId }).from(taskCompletions).where(eq(taskCompletions.userId, user.id));
    rows.forEach((r) => completed.add(r.taskId));
  }

  return (
    <div className="mx-auto max-w-5xl px-4 pb-4 pt-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.18em] text-flame">
            <ListChecks className="h-4 w-4" /> Görev panosu
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">Görevleri tamamla, puan kazan</h1>
          <p className="mt-2 max-w-xl text-sm text-ink-soft">
            Doğrulanmış görevler hem kişisel oyun puanını hem de ilçenin yarışma skorunu artırır.
            {user && ` Şu an ${user.gamePoints} oyuncı puanın var.`}
          </p>
        </div>
        {location.districtName && (
          <span className="flex items-center gap-1.5 rounded-full bg-leaf-soft px-3.5 py-2 text-xs font-extrabold text-leaf">
            <MapPin className="h-3.5 w-3.5" /> {location.districtName}
          </span>
        )}
      </div>

      <div className="mt-8 space-y-3">
        {tasks.map(({ task, district }) => {
          const meta = TYPE_LABELS[task.type] ?? TYPE_LABELS.daily;
          return (
            <div key={task.id} className="flex flex-col gap-3 rounded-3xl border border-line bg-white p-5 shadow-card sm:flex-row sm:items-center">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-flame-soft text-flame">
                <Sparkles className="h-6 w-6" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-base font-extrabold">{task.title}</p>
                  <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${meta.className}`}>{meta.label}</span>
                  {district && <span className="text-xs font-semibold text-ink-soft">{district.name}</span>}
                </div>
                <p className="mt-1 text-sm text-ink-soft">{task.description}</p>
                {task.expiresAt && (
                  <p className="mt-1.5 flex items-center gap-1 text-xs font-semibold text-ink-soft">
                    <Clock className="h-3.5 w-3.5" />
                    Son tarih: {new Date(task.expiresAt).toLocaleDateString("tr-TR", { day: "numeric", month: "long" })}
                  </p>
                )}
              </div>
              <TaskCompleteButton taskId={task.id} rewardPoints={task.rewardPoints} completed={completed.has(task.id)} />
            </div>
          );
        })}
        {tasks.length === 0 && (
          <p className="rounded-3xl bg-cream p-8 text-center text-sm text-ink-soft">
            Bu bölgede aktif görev yok. Farklı bir ilçe seçmeyi dene.
          </p>
        )}
      </div>
    </div>
  );
}
