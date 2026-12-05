/**
 * FAZ 13 — Oyun · Görev · İlçe yarışması · Hakediş (dm2 portu) veri katmanı.
 * Okuma: RLS altında anon-key istemcisi. Yazma: yalnızca dv_* RPC'leri (route handler'lar).
 * Puan bakiyesi `earnings` defterinin toplamıdır; PUAN ile NAKİT ayrı toplanır.
 */
import { createClient } from "@/lib/supabase/server";
import { currentUser } from "@/lib/session";
import { getLocale } from "@/lib/locale";
import type { SessionLite } from "@/components/Shell";

type Row = Record<string, unknown>;
const s = (v: unknown) => String(v ?? "");
const nul = (v: unknown) => (v == null ? null : String(v));
const n = (v: unknown) => Number(v ?? 0);

export type GameItem = { id: string; slug: string; name: string; description: string; imageUrl: string | null; district: string | null; rewardPoints: number; joined: boolean };
export type TaskItem = {
  id: string; title: string; description: string; type: string; verifyKind: "SELF" | "ORDER" | "MANUAL";
  district: string | null; rewardPoints: number; expiresAt: string | null; businessId: string | null;
  status: "PENDING" | "APPROVED" | "REJECTED" | null;
};
export type LeaderRow = { district: string; score: number; orderCount: number; taskCount: number; memberCount: number; competition: string; endsAt: string | null };
export type EarningRow = { id: string; kind: "POINTS" | "CASH"; type: string; points: number; amountCents: number; currency: string; status: string; description: string; createdAt: string };

/** Sayfa kabuğu için ortak oturum/dil bilgisi. */
export async function shellProps() {
  const [user, locale] = await Promise.all([currentUser(), getLocale()]);
  const session: SessionLite = user
    ? { id: user.id, name: user.name, email: user.email, role: user.role, businessId: user.businessId, referralCode: user.referralCode }
    : null;
  return { user, session, locale };
}

export async function listGames(userId: string | null): Promise<GameItem[]> {
  const sb = await createClient();
  const now = new Date().toISOString();
  const { data } = await sb.from("games").select("*").eq("active", true)
    .or(`starts_at.is.null,starts_at.lte.${now}`).or(`ends_at.is.null,ends_at.gte.${now}`).order("name");
  const joined = new Set<string>();
  if (userId) {
    const { data: gp } = await sb.from("game_participations").select("game_id").eq("user_id", userId);
    for (const r of (gp ?? []) as Row[]) joined.add(s(r.game_id));
  }
  return ((data ?? []) as Row[]).map((g) => ({
    id: s(g.id), slug: s(g.slug), name: s(g.name), description: s(g.description), imageUrl: nul(g.image_url),
    district: nul(g.district), rewardPoints: n(g.reward_points), joined: joined.has(s(g.id)),
  }));
}

export async function listTasks(userId: string | null, userDistrict: string | null): Promise<TaskItem[]> {
  const sb = await createClient();
  const { data } = await sb.from("tasks").select("*").eq("active", true).order("created_at", { ascending: false });
  const done = new Map<string, TaskItem["status"]>();
  if (userId) {
    const { data: tc } = await sb.from("task_completions").select("task_id,status").eq("user_id", userId);
    for (const r of (tc ?? []) as Row[]) done.set(s(r.task_id), s(r.status) as TaskItem["status"]);
  }
  const now = Date.now();
  return ((data ?? []) as Row[])
    .filter((t) => !t.expires_at || new Date(s(t.expires_at)).getTime() >= now)
    .filter((t) => !t.district || !userDistrict || s(t.district).toLowerCase() === userDistrict.toLowerCase())
    .map((t) => ({
      id: s(t.id), title: s(t.title), description: s(t.description), type: s(t.type),
      verifyKind: s(t.verify_kind) as TaskItem["verifyKind"], district: nul(t.district),
      rewardPoints: n(t.reward_points), expiresAt: nul(t.expires_at), businessId: nul(t.business_id),
      status: done.get(s(t.id)) ?? null,
    }));
}

export async function getLeaderboard(limit = 20): Promise<LeaderRow[]> {
  const sb = await createClient();
  const { data } = await sb.rpc("dv_leaderboard", { p_limit: limit });
  return ((Array.isArray(data) ? data : []) as Row[]).map((r) => ({
    district: s(r.district), score: n(r.score), orderCount: n(r.orderCount), taskCount: n(r.taskCount),
    memberCount: n(r.memberCount), competition: s(r.competition), endsAt: nul(r.endsAt),
  }));
}

export async function getEarnings(userId: string) {
  const sb = await createClient();
  const { data } = await sb.from("earnings").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(200);
  const rows: EarningRow[] = ((data ?? []) as Row[]).map((e) => ({
    id: s(e.id), kind: s(e.kind) as EarningRow["kind"], type: s(e.type), points: n(e.points), amountCents: n(e.amount_cents),
    currency: s(e.currency || "TRY"), status: s(e.status), description: s(e.description), createdAt: s(e.created_at),
  }));
  const pts = rows.filter((r) => r.kind === "POINTS" && (r.status === "APPROVED" || r.status === "PAID")).reduce((a, r) => a + r.points, 0);
  const cash = (st: string) => rows.filter((r) => r.kind === "CASH" && r.status === st).reduce((a, r) => a + r.amountCents, 0);
  return { rows, points: pts, cashPending: cash("PENDING"), cashApproved: cash("APPROVED"), cashPaid: cash("PAID") };
}

export const TASK_TYPE_LABEL: Record<string, string> = { DAILY: "Günlük", REGIONAL: "Bölgesel", SPONSOR: "Sponsorlu", DISCOVERY: "Keşif" };
export const VERIFY_LABEL: Record<string, string> = {
  SELF: "Hemen kazanılır", ORDER: "Tamamlanmış sipariş gerekir", MANUAL: "Yönetici onayı gerekir",
};
