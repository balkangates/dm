"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShoppingBasket, Trash2, Minus, Plus, MapPin, Bike, Store, ArrowRight, Loader2, CheckCircle2 } from "lucide-react";
import { useCart } from "@/components/CartProvider";

interface SavedAddress {
  address: {
    id: number; title: string; addressLine: string; isDefault: boolean;
    provinceId: number | null; districtId: number | null; neighborhoodId: number | null;
  };
  province: { name: string } | null;
  district: { name: string } | null;
  neighborhood: { name: string } | null;
}

export default function CartPage() {
  const { items, subtotal, updateQuantity, removeItem, clear } = useCart();
  const router = useRouter();
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [addressId, setAddressId] = useState<number | null>(null);
  const [deliveryType, setDeliveryType] = useState<"delivery" | "pickup">("delivery");
  const [courierType, setCourierType] = useState("network");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/addresses")
      .then((r) => r.json())
      .then((d) => {
        if (d.addresses) {
          setAddresses(d.addresses);
          const def = d.addresses.find((a: SavedAddress) => a.address.isDefault) ?? d.addresses[0];
          if (def) setAddressId(def.address.id);
        }
      });
  }, []);

  const brandId = items[0]?.brandId ?? null;
  const brandName = items[0]?.brandName ?? "";
  const brandSlug = items[0]?.brandSlug ?? "";
  const branchName = items[0]?.branchName ?? null;

  async function placeOrder() {
    if (!brandId) return;
    setLoading(true);
    setError(null);
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        brandId,
        items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        addressId,
        deliveryType,
        courierType,
        note,
      }),
    });
    const data = await res.json();
    setLoading(false);
    if (res.ok) {
      setSuccess(data.orderNo);
      clear();
      setTimeout(() => router.push("/siparislerim"), 1800);
    } else {
      setError(data.error ?? "Sipariş oluşturulamadı");
    }
  }

  if (success) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
        <CheckCircle2 className="h-16 w-16 text-leaf" />
        <h1 className="mt-5 text-2xl font-extrabold">Siparişin alındı!</h1>
        <p className="mt-2 text-sm text-ink-soft">
          Sipariş numaran: <strong className="text-ink">#{success}</strong>. Siparişin tedarikçi şubeye yönlendirildi, teslimat takibini siparişlerim sayfasından izleyebilirsin.
        </p>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
        <ShoppingBasket className="h-16 w-16 text-line" />
        <h1 className="mt-5 text-2xl font-extrabold">Sepetin boş</h1>
        <p className="mt-2 text-sm text-ink-soft">Çarşıdaki mağazalardan ürünler ekleyerek alışverişe başla.</p>
        <Link href="/#yakinimdaki" className="mt-6 rounded-full bg-flame px-6 py-3 text-sm font-extrabold text-white transition hover:bg-flame-dark">
          Mağazaları keşfet
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 pb-4 pt-8 sm:px-6">
      <h1 className="flex items-center gap-2 text-3xl font-extrabold tracking-tight">
        <ShoppingBasket className="h-7 w-7 text-flame" /> Sepetim
      </h1>

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          {/* Ürünler */}
          <div className="rounded-3xl border border-line bg-white p-5 shadow-card">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold">{brandName}</h2>
              <Link href={`/magaza/${brandSlug}`} className="text-xs font-extrabold text-flame">Mağazaya dön</Link>
            </div>
            {branchName && (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-ink-soft">
                <Store className="h-3.5 w-3.5 text-flame" /> Siparişin şu şubeden hazırlanacak: {branchName}
              </p>
            )}
            <div className="mt-4 space-y-3">
              {items.map((i) => (
                <div key={i.productId} className="flex items-center gap-3 rounded-2xl bg-paper p-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={i.image} alt={i.productName} className="h-14 w-14 shrink-0 rounded-xl object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold">{i.productName}</p>
                    <p className="text-sm font-extrabold text-flame">{(i.price * i.quantity).toLocaleString("tr-TR", { minimumFractionDigits: 2 })} ₺</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button onClick={() => updateQuantity(i.productId, i.quantity - 1)} className="grid h-8 w-8 place-items-center rounded-full border border-line bg-white transition hover:border-flame" aria-label="Azalt">
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-6 text-center text-sm font-extrabold">{i.quantity}</span>
                    <button onClick={() => updateQuantity(i.productId, i.quantity + 1)} className="grid h-8 w-8 place-items-center rounded-full border border-line bg-white transition hover:border-flame" aria-label="Arttır">
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                    <button onClick={() => removeItem(i.productId)} className="ml-1 grid h-8 w-8 place-items-center rounded-full text-red-500 transition hover:bg-red-50" aria-label="Kaldır">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Teslimat */}
          <div className="rounded-3xl border border-line bg-white p-5 shadow-card">
            <h2 className="flex items-center gap-2 text-base font-extrabold">
              <MapPin className="h-5 w-5 text-flame" /> Teslimat
            </h2>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              <button
                onClick={() => setDeliveryType("delivery")}
                className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition ${deliveryType === "delivery" ? "border-flame bg-flame-soft/60" : "border-line"}`}
              >
                <Bike className="h-5 w-5 text-flame" />
                <div>
                  <p className="text-sm font-extrabold">Adrese Teslim</p>
                  <p className="text-xs text-ink-soft">Kurye ile kapına gelsin</p>
                </div>
              </button>
              <button
                onClick={() => setDeliveryType("pickup")}
                className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition ${deliveryType === "pickup" ? "border-flame bg-flame-soft/60" : "border-line"}`}
              >
                <Store className="h-5 w-5 text-flame" />
                <div>
                  <p className="text-sm font-extrabold">Gel-Al</p>
                  <p className="text-xs text-ink-soft">Şubeden kendin al</p>
                </div>
              </button>
            </div>

            {deliveryType === "delivery" && (
              <>
                <div className="mt-4 space-y-2">
                  {addresses.map((a) => (
                    <label key={a.address.id} className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-3.5 transition ${addressId === a.address.id ? "border-flame bg-flame-soft/50" : "border-line"}`}>
                      <input type="radio" name="address" checked={addressId === a.address.id} onChange={() => setAddressId(a.address.id)} className="mt-1 accent-[#e8590c]" />
                      <div>
                        <p className="text-sm font-extrabold">{a.address.title} {a.address.isDefault && <span className="ml-1 rounded-full bg-cream px-2 py-0.5 text-[10px]">Varsayılan</span>}</p>
                        <p className="text-xs text-ink-soft">{a.address.addressLine}</p>
                        {(a.district || a.neighborhood) && (
                          <p className="text-xs font-semibold text-ink-soft">{a.province?.name} / {a.district?.name} / {a.neighborhood?.name}</p>
                        )}
                      </div>
                    </label>
                  ))}
                  {addresses.length === 0 && (
                    <p className="rounded-2xl bg-cream p-4 text-sm text-ink-soft">
                      Kayıtlı adresin yok. <Link href="/hesabim" className="font-extrabold text-flame">Hesabından adres ekle</Link> veya gel-al seç.
                    </p>
                  )}
                </div>

                <div className="mt-4">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-ink-soft">Kurye seçeneği</p>
                  <div className="mt-2 grid gap-2 sm:grid-cols-3">
                    {[
                      { value: "network", label: "DampingVar ağı" },
                      { value: "own", label: "İşletme kuryesi" },
                      { value: "third_party", label: "Anlaşmalı kurye" },
                    ].map((c) => (
                      <button
                        key={c.value}
                        onClick={() => setCourierType(c.value)}
                        className={`rounded-xl border px-3 py-2.5 text-xs font-extrabold transition ${courierType === c.value ? "border-flame bg-flame-soft/60 text-flame-dark" : "border-line text-ink-soft"}`}
                      >
                        {c.label}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Sipariş notu (isteğe bağlı)"
              className="mt-4 w-full rounded-2xl border border-line bg-paper px-4 py-3 text-sm outline-none transition focus:border-flame"
              rows={2}
            />
          </div>
        </div>

        {/* Özet */}
        <aside className="h-fit rounded-3xl border border-line bg-white p-5 shadow-card lg:sticky lg:top-24">
          <h2 className="text-base font-extrabold">Sipariş özeti</h2>
          <div className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-ink-soft">Ara toplam</span><strong>{subtotal.toLocaleString("tr-TR", { minimumFractionDigits: 2 })} ₺</strong></div>
            <div className="flex justify-between"><span className="text-ink-soft">Teslimat</span><strong>{deliveryType === "pickup" ? "Ücretsiz (Gel-Al)" : "Şube tarifesi"}</strong></div>
            <div className="border-t border-line pt-2.5">
              <div className="flex justify-between text-base"><span className="font-extrabold">Toplam</span><strong className="text-flame">{subtotal.toLocaleString("tr-TR", { minimumFractionDigits: 2 })} ₺</strong></div>
            </div>
          </div>
          <p className="mt-3 rounded-2xl bg-leaf-soft p-3 text-xs leading-relaxed text-leaf">
            Siparişin, adresine hizmet verebilen en yakın aktif tedarikçi şubeye yönlendirilir.
            Teslim edilen her sipariş ilçene puan kazandırır.
          </p>
          {error && <p className="mt-3 rounded-2xl bg-red-50 p-3 text-xs font-bold text-red-600">{error}</p>}
          <button
            onClick={placeOrder}
            disabled={loading || (deliveryType === "delivery" && !addressId)}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-flame px-5 py-3.5 text-sm font-extrabold text-white transition hover:bg-flame-dark disabled:opacity-50"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
            Siparişi onayla
          </button>
        </aside>
      </div>
    </div>
  );
}
