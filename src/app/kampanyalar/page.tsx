import Link from "next/link";
import { BadgePercent, MapPin, Clock, ArrowRight } from "lucide-react";
import { getActiveCampaigns } from "@/lib/data";
import { getSelectedLocation } from "@/lib/location";

export const dynamic = "force-dynamic";

export default async function CampaignsPage() {
  const location = await getSelectedLocation();
  const campaigns = await getActiveCampaigns(location.districtId);

  return (
    <div className="mx-auto max-w-7xl px-4 pb-4 pt-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.18em] text-flame">
            <BadgePercent className="h-4 w-4" /> Kampanyalar
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
            {location.districtName ? `${location.districtName} kampanyaları` : "Aktif kampanyalar"}
          </h1>
          <p className="mt-2 max-w-xl text-sm text-ink-soft">
            Seçilen bölgedeki gerçek kampanyalar. Kampanya kullanımı ilçe puanına da katkı sağlar.
          </p>
        </div>
        {location.districtName && (
          <span className="flex items-center gap-1.5 rounded-full bg-leaf-soft px-3.5 py-2 text-xs font-extrabold text-leaf">
            <MapPin className="h-3.5 w-3.5" /> {location.provinceName} / {location.districtName}
          </span>
        )}
      </div>

      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {campaigns.map(({ campaign, brand, district }) => (
          <Link
            key={campaign.id}
            href={`/magaza/${brand.slug}`}
            className="group overflow-hidden rounded-3xl border border-line bg-white shadow-card transition hover:-translate-y-1 hover:shadow-lift"
          >
            <div className="relative h-48 overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={campaign.image} alt={campaign.title} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" loading="lazy" />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/75 via-transparent to-transparent" />
              <span className="absolute left-3 top-3 rounded-full bg-flame px-3 py-1.5 text-xs font-extrabold text-white">
                {campaign.discountType === "percent" ? `%${campaign.discountValue} indirim` : campaign.discountType === "free_delivery" ? "Ücretsiz teslimat" : `${campaign.discountValue} ₺ indirim`}
              </span>
              <h2 className="absolute bottom-3 left-4 right-4 text-lg font-extrabold text-white">{campaign.title}</h2>
            </div>
            <div className="p-5">
              <p className="text-sm text-ink-soft">{campaign.description}</p>
              <div className="mt-3 flex items-center justify-between text-xs font-semibold text-ink-soft">
                <span>{brand.name}</span>
                {district && <span>{district.name}</span>}
              </div>
              {campaign.endsAt && (
                <p className="mt-2 flex items-center gap-1 text-xs font-semibold text-ink-soft">
                  <Clock className="h-3.5 w-3.5" />
                  Bitiş: {new Date(campaign.endsAt).toLocaleDateString("tr-TR", { day: "numeric", month: "long" })}
                </p>
              )}
              <span className="mt-4 flex items-center gap-1.5 text-sm font-extrabold text-flame">
                Kampanyayı kullan <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
              </span>
            </div>
          </Link>
        ))}
        {campaigns.length === 0 && (
          <p className="rounded-3xl bg-cream p-8 text-center text-sm text-ink-soft sm:col-span-2 lg:col-span-3">
            Bu bölgede aktif kampanya yok.
          </p>
        )}
      </div>
    </div>
  );
}
