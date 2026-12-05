"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { User, MapPin, LogOut, Plus, Trophy, Loader2, Check } from "lucide-react";

interface SavedAddress {
  address: { id: number; title: string; addressLine: string; isDefault: boolean };
  province: { name: string } | null;
  district: { name: string } | null;
  neighborhood: { name: string } | null;
}

export default function AccountPage() {
  const router = useRouter();
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [provinces, setProvinces] = useState<{ id: number; name: string }[]>([]);
  const [districts, setDistricts] = useState<{ id: number; name: string }[]>([]);
  const [neighborhoods, setNeighborhoods] = useState<{ id: number; name: string }[]>([]);
  const [form, setForm] = useState({ title: "", addressLine: "", provinceId: "", districtId: "", neighborhoodId: "" });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function loadAddresses() {
    const res = await fetch("/api/addresses");
    const data = await res.json();
    if (data.addresses) setAddresses(data.addresses);
  }

  useEffect(() => {
    loadAddresses();
    fetch("/api/location?level=provinces").then((r) => r.json()).then((d) => setProvinces(d.provinces ?? []));
  }, []);

  useEffect(() => {
    if (!form.provinceId) return;
    fetch(`/api/location?level=districts&provinceId=${form.provinceId}`).then((r) => r.json()).then((d) => setDistricts(d.districts ?? []));
  }, [form.provinceId]);

  useEffect(() => {
    if (!form.districtId) return;
    fetch(`/api/location?level=neighborhoods&districtId=${form.districtId}`).then((r) => r.json()).then((d) => setNeighborhoods(d.neighborhoods ?? []));
  }, [form.districtId]);

  async function addAddress(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await fetch("/api/addresses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: form.title,
        addressLine: form.addressLine,
        provinceId: form.provinceId ? Number(form.provinceId) : null,
        districtId: form.districtId ? Number(form.districtId) : null,
        neighborhoodId: form.neighborhoodId ? Number(form.neighborhoodId) : null,
        isDefault: addresses.length === 0,
      }),
    });
    setSaving(false);
    if (res.ok) {
      setForm({ title: "", addressLine: "", provinceId: "", districtId: "", neighborhoodId: "" });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      loadAddresses();
    }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  const selectClass = "w-full appearance-none rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-flame";
  const inputClass = "w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-flame";

  return (
    <div className="mx-auto max-w-4xl px-4 pb-4 pt-8 sm:px-6">
      <h1 className="flex items-center gap-2 text-3xl font-extrabold tracking-tight">
        <User className="h-7 w-7 text-flame" /> Hesabım
      </h1>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        {/* Adresler */}
        <div className="rounded-3xl border border-line bg-white p-6 shadow-card">
          <h2 className="flex items-center gap-2 text-base font-extrabold">
            <MapPin className="h-5 w-5 text-flame" /> Kayıtlı adreslerim
          </h2>
          <div className="mt-4 space-y-2.5">
            {addresses.map((a) => (
              <div key={a.address.id} className="rounded-2xl bg-paper p-3.5">
                <p className="text-sm font-extrabold">
                  {a.address.title}
                  {a.address.isDefault && <span className="ml-2 rounded-full bg-leaf-soft px-2 py-0.5 text-[10px] font-extrabold text-leaf">Varsayılan</span>}
                </p>
                <p className="mt-0.5 text-xs text-ink-soft">{a.address.addressLine}</p>
                {(a.district || a.neighborhood) && (
                  <p className="text-xs font-semibold text-ink-soft">{a.province?.name} / {a.district?.name} / {a.neighborhood?.name}</p>
                )}
              </div>
            ))}
            {addresses.length === 0 && <p className="text-sm text-ink-soft">Henüz adres eklemedin.</p>}
          </div>

          <form onSubmit={addAddress} className="mt-5 space-y-2.5 border-t border-line pt-5">
            <p className="flex items-center gap-1.5 text-sm font-extrabold"><Plus className="h-4 w-4 text-flame" /> Adres ekle</p>
            <input className={inputClass} placeholder="Başlık (Ev, İş...)" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
            <input className={inputClass} placeholder="Açık adres" value={form.addressLine} onChange={(e) => setForm({ ...form, addressLine: e.target.value })} required />
            <div className="grid grid-cols-3 gap-2">
              <select className={selectClass} value={form.provinceId} onChange={(e) => setForm({ ...form, provinceId: e.target.value, districtId: "", neighborhoodId: "" })}>
                <option value="">İl</option>
                {provinces.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              <select className={selectClass} value={form.districtId} onChange={(e) => setForm({ ...form, districtId: e.target.value, neighborhoodId: "" })}>
                <option value="">İlçe</option>
                {districts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
              <select className={selectClass} value={form.neighborhoodId} onChange={(e) => setForm({ ...form, neighborhoodId: e.target.value })}>
                <option value="">Mahalle</option>
                {neighborhoods.map((n) => <option key={n.id} value={n.id}>{n.name}</option>)}
              </select>
            </div>
            <button type="submit" disabled={saving} className="flex w-full items-center justify-center gap-2 rounded-full bg-flame px-5 py-3 text-sm font-extrabold text-white transition hover:bg-flame-dark disabled:opacity-60">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : saved ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              {saved ? "Eklendi" : "Adresi kaydet"}
            </button>
          </form>
        </div>

        {/* Hızlı bağlantılar */}
        <div className="space-y-4">
          <div className="rounded-3xl border border-line bg-white p-6 shadow-card">
            <h2 className="flex items-center gap-2 text-base font-extrabold">
              <Trophy className="h-5 w-5 text-flame" /> Yarışma ve oyun
            </h2>
            <p className="mt-2 text-sm text-ink-soft">
              İlçeni seç, yarışmaya katıl, görevleri tamamla ve ilçeni zirveye taşı.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <a href="/ilceler-yarisiyor" className="rounded-full bg-flame px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-flame-dark">İlçeler Yarışıyor</a>
              <a href="/oyunlar" className="rounded-full bg-cream px-4 py-2.5 text-xs font-extrabold text-ink transition hover:bg-line">Oyunlar</a>
              <a href="/gorevler" className="rounded-full bg-cream px-4 py-2.5 text-xs font-extrabold text-ink transition hover:bg-line">Görevler</a>
              <a href="/kazanclarim" className="rounded-full bg-cream px-4 py-2.5 text-xs font-extrabold text-ink transition hover:bg-line">Kazançlarım</a>
            </div>
          </div>

          <div className="rounded-3xl border border-line bg-white p-6 shadow-card">
            <h2 className="text-base font-extrabold">Kurumsal</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              <a href="/isletme" className="rounded-full bg-cream px-4 py-2.5 text-xs font-extrabold text-ink transition hover:bg-line">İşletme Paneli</a>
              <a href="/admin" className="rounded-full bg-cream px-4 py-2.5 text-xs font-extrabold text-ink transition hover:bg-line">Admin Paneli</a>
            </div>
          </div>

          <button
            onClick={logout}
            className="flex w-full items-center justify-center gap-2 rounded-full border border-red-200 bg-red-50 px-5 py-3.5 text-sm font-extrabold text-red-600 transition hover:bg-red-100"
          >
            <LogOut className="h-4 w-4" /> Çıkış yap
          </button>
        </div>
      </div>
    </div>
  );
}
