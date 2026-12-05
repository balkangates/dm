"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { MapPin, Navigation, Loader2, Check, ChevronDown } from "lucide-react";
import type { SelectedLocation } from "@/lib/location";

interface Province { id: number; name: string }
interface District { id: number; name: string }
interface Neighborhood { id: number; name: string }

export default function LocationPicker({ location, compact = false }: { location: SelectedLocation; compact?: boolean }) {
  const router = useRouter();
  const [provinces, setProvinces] = useState<Province[]>([]);
  const [districts, setDistricts] = useState<District[]>([]);
  const [neighborhoods, setNeighborhoods] = useState<Neighborhood[]>([]);
  const [provinceId, setProvinceId] = useState<string>(location.provinceId?.toString() ?? "");
  const [districtId, setDistrictId] = useState<string>(location.districtId?.toString() ?? "");
  const [neighborhoodId, setNeighborhoodId] = useState<string>(location.neighborhoodId?.toString() ?? "");
  const [locating, setLocating] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch("/api/location?level=provinces")
      .then((r) => r.json())
      .then((d) => setProvinces(d.provinces ?? []));
  }, []);

  useEffect(() => {
    if (!provinceId) { setDistricts([]); return; }
    fetch(`/api/location?level=districts&provinceId=${provinceId}`)
      .then((r) => r.json())
      .then((d) => setDistricts(d.districts ?? []));
  }, [provinceId]);

  useEffect(() => {
    if (!districtId) { setNeighborhoods([]); return; }
    fetch(`/api/location?level=neighborhoods&districtId=${districtId}`)
      .then((r) => r.json())
      .then((d) => setNeighborhoods(d.neighborhoods ?? []));
  }, [districtId]);

  async function applyLocation(payload: Record<string, number | null>) {
    await fetch("/api/location", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setSaved(true);
    router.refresh();
    setTimeout(() => setSaved(false), 2000);
  }

  function handleUseMyLocation() {
    if (!("geolocation" in navigator)) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        setLocating(false);
        // Koordinata en yakın mahalleyi bulmak için API'ye sor
        const res = await fetch(`/api/location?level=nearest&lat=${pos.coords.latitude}&lng=${pos.coords.longitude}`);
        const data = await res.json();
        if (data.neighborhood) {
          setProvinceId(data.province.id.toString());
          setDistrictId(data.district.id.toString());
          setNeighborhoodId(data.neighborhood.id.toString());
          await applyLocation({
            provinceId: data.province.id,
            districtId: data.district.id,
            neighborhoodId: data.neighborhood.id,
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          });
        } else {
          await applyLocation({ provinceId: null, districtId: null, neighborhoodId: null, lat: pos.coords.latitude, lng: pos.coords.longitude });
        }
      },
      () => setLocating(false),
      { timeout: 8000 },
    );
  }

  const selectClass =
    "w-full appearance-none rounded-xl border border-line bg-white px-3.5 py-2.5 pr-9 text-sm font-semibold text-ink shadow-card outline-none transition focus:border-flame";

  return (
    <div className={compact ? "" : "rounded-3xl border border-line bg-white p-5 shadow-card"}>
      {!compact && (
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-base font-extrabold">
            <MapPin className="h-5 w-5 text-flame" />
            Teslimat adresin neresi?
          </h3>
          {saved && (
            <span className="flex items-center gap-1 rounded-full bg-leaf-soft px-2.5 py-1 text-xs font-bold text-leaf">
              <Check className="h-3.5 w-3.5" /> Kaydedildi
            </span>
          )}
        </div>
      )}

      <div className={`grid gap-2.5 ${compact ? "grid-cols-1" : "mt-4 sm:grid-cols-3"}`}>
        <div className="relative">
          <select
            className={selectClass}
            value={provinceId}
            onChange={(e) => {
              setProvinceId(e.target.value);
              setDistrictId("");
              setNeighborhoodId("");
            }}
          >
            <option value="">İl seç</option>
            {provinces.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
        </div>

        <div className="relative">
          <select
            className={selectClass}
            value={districtId}
            disabled={!provinceId}
            onChange={(e) => {
              setDistrictId(e.target.value);
              setNeighborhoodId("");
            }}
          >
            <option value="">İlçe seç</option>
            {districts.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
        </div>

        <div className="relative">
          <select
            className={selectClass}
            value={neighborhoodId}
            disabled={!districtId}
            onChange={(e) => setNeighborhoodId(e.target.value)}
          >
            <option value="">Mahalle seç</option>
            {neighborhoods.map((n) => (
              <option key={n.id} value={n.id}>{n.name}</option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          onClick={handleUseMyLocation}
          disabled={locating}
          className="flex items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-sm font-bold text-white transition hover:bg-night-soft disabled:opacity-60"
        >
          {locating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Navigation className="h-4 w-4" />}
          Konumumu kullan
        </button>
        <button
          onClick={() =>
            applyLocation({
              provinceId: provinceId ? Number(provinceId) : null,
              districtId: districtId ? Number(districtId) : null,
              neighborhoodId: neighborhoodId ? Number(neighborhoodId) : null,
              lat: null,
              lng: null,
            })
          }
          disabled={!provinceId}
          className="rounded-full bg-flame px-4 py-2.5 text-sm font-bold text-white transition hover:bg-flame-dark disabled:opacity-40"
        >
          Bölgemi uygula
        </button>
        <p className="w-full text-xs text-ink-soft sm:w-auto">
          Konum izni verirsen açık rızanla mevcut konumun alınır; vermezsen manuel seçimle devam edersin.
        </p>
      </div>
    </div>
  );
}
