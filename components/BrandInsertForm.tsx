"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { Button, Field, Input, Select } from "@/components/ds";

export type BrandOfferRow = {
  id: string;
  title: string;
  status: string;
  clicks: number;
  discountRate: number | null;
  endsAt: string | null;
};

const CATEGORIES = ["genel", "moda", "elektronik", "ev-yasam", "kozmetik", "market", "seyahat", "yeme-icme", "spor"];
const MAX_FILES = 12;
const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED = ["image/jpeg", "image/png", "image/webp"];

export default function BrandInsertForm({ businessId, brandName, offers }: { businessId: string; brandName: string; offers: BrandOfferRow[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const files = (fd.getAll("images") as File[]).filter((f) => f.size > 0);

    if (files.length > MAX_FILES) return setMsg({ tone: "err", text: `En fazla ${MAX_FILES} görsel yükleyebilirsin.` });
    for (const f of files) {
      if (!ALLOWED.includes(f.type)) return setMsg({ tone: "err", text: `${f.name}: yalnızca JPG, PNG veya WebP.` });
      if (f.size > MAX_BYTES) return setMsg({ tone: "err", text: `${f.name}: 5 MB sınırını aşıyor.` });
    }

    setBusy(true);
    setMsg(null);
    try {
      const sb = getBrowserSupabase();
      const urls: string[] = [];
      for (const f of files) {
        const ext = f.type === "image/png" ? "png" : f.type === "image/webp" ? "webp" : "jpg";
        const path = `${businessId}/inserts/${crypto.randomUUID()}.${ext}`;
        const { error } = await sb.storage.from("campaign-media").upload(path, f, { contentType: f.type, upsert: false });
        if (error) throw new Error(`Görsel yüklenemedi: ${error.message}`);
        urls.push(sb.storage.from("campaign-media").getPublicUrl(path).data.publicUrl);
      }

      const endsRaw = String(fd.get("endsAt") ?? "");
      const res = await fetch("/api/brand-insert", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          businessId,
          title: fd.get("title"),
          targetUrl: fd.get("targetUrl"),
          discountRate: fd.get("discountRate"),
          couponCode: fd.get("couponCode"),
          category: fd.get("category"),
          // Tarih alanı yerel gün sonu olarak gönderilir.
          endsAt: endsRaw ? new Date(`${endsRaw}T23:59:59`).toISOString() : null,
          imageUrls: urls,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) throw new Error(json.error ?? "Kampanya kaydedilemedi.");

      form.reset();
      setMsg({ tone: "ok", text: "Kampanyanız vitrinde yayına alındı!" });
      router.refresh();
    } catch (err) {
      setMsg({ tone: "err", text: err instanceof Error ? err.message : "Beklenmeyen hata." });
    } finally {
      setBusy(false);
    }
  }

  const totalClicks = offers.reduce((a, o) => a + o.clicks, 0);

  return (
    <div className="mx-auto max-w-[860px] space-y-10 px-4 py-10 sm:px-6">
      <div>
        <p className="text-[0.72rem] font-semibold uppercase tracking-[0.14em] text-accent">{brandName}</p>
        <h1 className="mt-1 font-display text-[1.8rem] font-extrabold tracking-tight">Ücretsiz kampanya / insert ekle</h1>
        <p className="mt-2 max-w-[60ch] text-[0.92rem] text-muted">
          Hedef linkine <code>{"{click_id}"}</code> yazarsan takip kimliği tam o noktaya yerleşir; yazmazsan alan adına göre uygun parametre otomatik eklenir.
        </p>
      </div>

      <form onSubmit={onSubmit} className="card space-y-5 p-5 sm:p-6">
        <Field label="Kampanya / insert başlığı" required>
          <Input name="title" required minLength={3} maxLength={140} placeholder="Örn. Yılbaşı koleksiyonunda sepette ekstra indirim" />
        </Field>
        <Field label="Hedef link (kampanya sayfası / affiliate linki)" required hint="https:// ile başlamalı.">
          <Input name="targetUrl" type="url" required placeholder="https://marka.com/kampanya?aff=…" />
        </Field>
        <div className="grid gap-5 sm:grid-cols-3">
          <Field label="İndirim oranı (%)">
            <Input name="discountRate" type="number" min={1} max={99} inputMode="numeric" placeholder="20" />
          </Field>
          <Field label="Kupon kodu">
            <Input name="couponCode" maxLength={32} placeholder="YILBASI20" />
          </Field>
          <Field label="Kategori">
            <Select name="category" defaultValue="genel">
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </Select>
          </Field>
        </div>
        <Field label="İnsert / katalog görselleri" hint={`JPG, PNG veya WebP · en çok ${MAX_FILES} dosya · her biri 5 MB'a kadar.`}>
          <Input name="images" type="file" accept={ALLOWED.join(",")} multiple />
        </Field>
        <Field label="Son geçerlilik tarihi" hint="Boş bırakırsan süresiz yayında kalır.">
          <Input name="endsAt" type="date" min={new Date().toISOString().slice(0, 10)} />
        </Field>

        {msg ? (
          <p role="status" className={`rounded-[3px] border-2 px-3 py-2 text-[0.88rem] font-semibold ${msg.tone === "ok" ? "border-positive/40 text-positive" : "border-danger/40 text-danger"}`}>
            {msg.text}
          </p>
        ) : null}

        <Button type="submit" size="lg" loading={busy} disabled={busy}>Vitrinde yayınla</Button>
      </form>

      <section>
        <h2 className="font-display text-[1.15rem] font-bold">Yayındaki kampanyalarım</h2>
        <p className="mt-1 text-[0.8rem] text-muted">
          Toplam tıklama: <strong className="tabular text-ink">{totalClicks}</strong> — tıklama satın alma anlamına gelmez.
        </p>
        {offers.length ? (
          <div className="mt-3 overflow-x-auto rounded-[4px] border border-line">
            <table className="w-full min-w-[520px] text-left text-[0.86rem]">
              <thead className="bg-canvas text-[0.72rem] uppercase tracking-[0.1em] text-muted">
                <tr><th className="px-3 py-2">Kampanya</th><th className="px-3 py-2">Durum</th><th className="px-3 py-2">İndirim</th><th className="px-3 py-2">Bitiş</th><th className="px-3 py-2 text-right">Tıklama</th></tr>
              </thead>
              <tbody>
                {offers.map((o) => (
                  <tr key={o.id} className="border-t border-line">
                    <td className="px-3 py-2 font-semibold">{o.title}</td>
                    <td className="px-3 py-2">{o.status === "ACTIVE" ? "Yayında" : o.status === "EXPIRED" ? "Süresi doldu" : "Duraklatıldı"}</td>
                    <td className="px-3 py-2">{o.discountRate ? `%${o.discountRate}` : "—"}</td>
                    <td className="px-3 py-2">{o.endsAt ? new Date(o.endsAt).toLocaleDateString("tr-TR") : "Süresiz"}</td>
                    <td className="tabular px-3 py-2 text-right">{o.clicks}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mt-3 text-[0.88rem] text-muted">Henüz kampanyan yok.</p>
        )}
        <p className="mt-4 text-[0.8rem]"><a className="font-semibold text-accent" href="/panel?s=overview">Gelişmiş işletme paneli →</a></p>
      </section>
    </div>
  );
}
