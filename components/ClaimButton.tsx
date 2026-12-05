"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, useToast } from "@/components/ds";

/** Görev/oyun eylemi: POST → toast → sayfayı yenile. Giriş yoksa girişe yönlendirir. */
export default function ClaimButton({ url, label, doneLabel, done = false, loggedIn }: {
  url: string; label: string; doneLabel: string; done?: boolean; loggedIn: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  if (done) return <span className="text-[0.82rem] font-semibold text-positive">{doneLabel}</span>;
  async function go() {
    if (!loggedIn) { router.push(`/giris?next=${encodeURIComponent(window.location.pathname)}`); return; }
    setBusy(true);
    try {
      const r = await fetch(url, { method: "POST" });
      const j = (await r.json().catch(() => ({}))) as { ok?: boolean; error?: string; points?: number; status?: string };
      if (j.ok) {
        toast.push(j.status === "PENDING" ? { title: "Gönderildi", desc: "Yönetici onayından sonra puan işlenir.", tone: "info" } : { title: `+${j.points ?? 0} puan kazandın`, tone: "positive" });
        router.refresh();
      } else toast.push({ title: "İşlem yapılamadı", desc: j.error, tone: "danger" });
    } finally { setBusy(false); }
  }
  return <Button size="sm" onClick={go} loading={busy}>{label}</Button>;
}
