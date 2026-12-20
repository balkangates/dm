import { timingSafeEqual } from "node:crypto";
import { createClient } from "@/lib/supabase/server";
import { scrapeBrandInsertPage } from "@/lib/importers/insertScraper";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Otomatik bakım (cron):
 *   1) Süresi dolan fırsatları EXPIRED yapar (dv_expire_offers).
 *   2) source_url tanımlı aktif fırsatların kaynak sayfalarını tarayıp yeni
 *      insert görsellerini yazar (dv_sync_offer_inserts; service_role gerekmez).
 *
 * Kimlik: `Authorization: Bearer <CRON_SECRET>` (Vercel Cron bunu kendisi ekler)
 *         veya `x-cron-secret: <CRON_SECRET>`.
 */
function authorized(req: Request): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return false;
  const given = (req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? req.headers.get("x-cron-secret") ?? "").trim();
  const a = Buffer.from(given);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

async function run(req: Request) {
  if (!process.env.CRON_SECRET?.trim()) {
    return Response.json({ ok: false, error: "CRON_SECRET tanımlı değil." }, { status: 503 });
  }
  if (!authorized(req)) return Response.json({ ok: false, error: "Yetkisiz." }, { status: 401 });

  const sb = await createClient();
  const { data: expired, error: expErr } = await sb.rpc("dv_expire_offers");
  if (expErr) return Response.json({ ok: false, error: expErr.message }, { status: 500 });

  // En uzun süredir güncellenmeyen 15 kaynaklı fırsat (zaman aşımı sınırı için).
  const { data: rows } = await sb
    .from("affiliate_offers")
    .select("id, source_url")
    .eq("status", "ACTIVE")
    .not("source_url", "is", null)
    .order("last_updated", { ascending: true })
    .limit(15);

  let scanned = 0;
  let updated = 0;
  const errors: { id: string; error: string }[] = [];
  for (const r of (rows ?? []) as { id: string; source_url: string }[]) {
    scanned += 1;
    try {
      const found = await scrapeBrandInsertPage(r.source_url);
      const { data } = await sb.rpc("dv_sync_offer_inserts", {
        p_offer_id: r.id,
        p_images: found.images,
        p_discount: found.discountRate,
      });
      if ((data as { ok?: boolean; images?: number } | null)?.images) updated += 1;
    } catch (e) {
      errors.push({ id: r.id, error: e instanceof Error ? e.message.slice(0, 120) : "hata" });
    }
  }

  return Response.json({ ok: true, expired: expired ?? 0, scanned, updated, errors });
}

export const GET = run;
export const POST = run;
