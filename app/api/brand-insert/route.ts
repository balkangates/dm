import { jsonError } from "@/lib/auth-actions";
import { getSessionUser } from "@/lib/authz";
import { isHttpUrl, slugifyTr } from "@/lib/affiliate";
import { createClient } from "@/lib/supabase/server";
import { randomBytes } from "node:crypto";

export const dynamic = "force-dynamic";

const DISCLOSURE =
  "Bu bağlantı izleme parametresi içerir; DampingVar yönlendirme sonrası yapılan alışverişlerden komisyon alabilir. Alışveriş ve ödeme doğrudan markanın sitesinde gerçekleşir.";

/**
 * Marka/işletme personeli: tek adımlı kampanya + insert yayını.
 * Yazma, oturum istemcisiyle yapılır; son sınır RLS'tir (affiliate_offers_brand_insert).
 * Görseller tarayıcıdan campaign-media/<businessId>/… altına yüklenir; burada yalnızca
 * o yola ait kamuya açık Supabase URL'leri kabul edilir.
 */
export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return jsonError(401, "Oturum gerekli.");
  if (user.role !== "BUSINESS" && user.role !== "ADMIN") return jsonError(403, "Bu işlem yalnızca işletme hesapları içindir.");

  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const businessId = user.role === "ADMIN" ? String(body.businessId ?? "") : user.businessId ?? "";
  if (!businessId) return jsonError(400, "İşletme kaydı bulunamadı.");

  const title = String(body.title ?? "").trim();
  const targetUrl = String(body.targetUrl ?? "").trim();
  if (title.length < 3 || title.length > 140) return jsonError(400, "Başlık 3–140 karakter olmalı.");
  if (!isHttpUrl(targetUrl)) return jsonError(400, "Hedef link geçerli bir http(s) adresi olmalı.");

  let discount: number | null = null;
  if (body.discountRate !== undefined && body.discountRate !== null && String(body.discountRate) !== "") {
    discount = Math.round(Number(body.discountRate));
    if (!Number.isFinite(discount) || discount < 1 || discount > 99) return jsonError(400, "İndirim oranı 1–99 olmalı.");
  }

  const coupon = String(body.couponCode ?? "").trim().toUpperCase();
  if (coupon && !/^[A-Z0-9_-]{2,32}$/.test(coupon)) return jsonError(400, "Kupon kodu 2–32 harf/rakam olmalı.");

  let endsAt: string | null = null;
  if (body.endsAt) {
    const d = new Date(String(body.endsAt));
    if (Number.isNaN(d.getTime())) return jsonError(400, "Son geçerlilik tarihi geçersiz.");
    if (d.getTime() < Date.now()) return jsonError(400, "Son geçerlilik tarihi geçmişte olamaz.");
    endsAt = d.toISOString();
  }

  const supaUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "") ?? "";
  const prefix = `${supaUrl}/storage/v1/object/public/campaign-media/${businessId}/`;
  const images = (Array.isArray(body.imageUrls) ? body.imageUrls : []).map(String);
  if (images.length > 12) return jsonError(400, "En fazla 12 görsel.");
  if (images.some((u) => !supaUrl || !u.startsWith(prefix))) return jsonError(400, "Görseller işletmenin kendi klasöründen olmalı.");

  const category = /^[a-z0-9-]{2,32}$/.test(String(body.category ?? "")) ? String(body.category) : "genel";
  const sourceRaw = String(body.sourceUrl ?? "").trim();
  if (sourceRaw && !isHttpUrl(sourceRaw)) return jsonError(400, "Kaynak sayfa adresi geçersiz.");

  const sb = await createClient();
  const { data: biz } = await sb.from("businesses").select("name").eq("id", businessId).maybeSingle();
  const brand = String((biz as { name?: unknown } | null)?.name ?? "").trim() || "Marka";

  const { data, error } = await sb
    .from("affiliate_offers")
    .insert({
      slug: `${slugifyTr(`${brand}-${title}`).slice(0, 60)}-${randomBytes(3).toString("hex")}`,
      merchant: brand,
      brand,
      title,
      category,
      country: "TR",
      destination_url: targetUrl,
      currency: "TRY",
      disclosure: DISCLOSURE,
      status: "ACTIVE",
      is_sample: false,
      is_sponsored: false,
      integration_type: "DIRECT_BRAND",
      business_id: businessId,
      insert_images: images,
      image_url: images[0] ?? null,
      discount_rate: discount,
      coupon_code: coupon || null,
      ends_at: endsAt,
      source_url: sourceRaw || null,
    })
    .select("id, slug")
    .single();
  if (error) return jsonError(400, error.message);
  return Response.json({ ok: true, offer: data });
}

/** Markanın kendi yayındaki fırsatları + tıklama sayıları. */
export async function GET() {
  const user = await getSessionUser();
  if (!user || (user.role !== "BUSINESS" && user.role !== "ADMIN") || !user.businessId) return jsonError(403, "Erişim yok.");
  const sb = await createClient();
  const { data } = await sb
    .from("affiliate_offers")
    .select("id, title, status, clicks, discount_rate, ends_at")
    .eq("business_id", user.businessId)
    .order("created_at", { ascending: false })
    .limit(50);
  return Response.json({ ok: true, offers: data ?? [] });
}
