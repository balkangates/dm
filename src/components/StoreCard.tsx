import Link from "next/link";
import { BadgeCheck, Clock, MapPin, ArrowRight, Store } from "lucide-react";
import type { BrandWithBranches } from "@/lib/data";
import { formatDistance } from "@/lib/location";

export default function StoreCard({ data }: { data: BrandWithBranches }) {
  const { brand, nearestBranch, campaign } = data;
  const serving = nearestBranch?.servesAddress ?? false;
  const open = nearestBranch?.isOpen && nearestBranch?.acceptsOrders;

  return (
    <Link
      href={`/magaza/${brand.slug}`}
      className="group flex flex-col overflow-hidden rounded-3xl border border-line bg-white shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-lift"
    >
      <div className="relative h-44 overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={brand.coverImage}
          alt={brand.name}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/55 via-transparent to-transparent" />
        <div className="absolute left-3 top-3 flex items-center gap-1.5">
          <span className="flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-extrabold text-ink">
            <Store className="h-3 w-3 text-flame" /> Sanal Mağaza
          </span>
          {brand.isVerified && (
            <span className="flex items-center gap-1 rounded-full bg-leaf px-2.5 py-1 text-[11px] font-extrabold text-white">
              <BadgeCheck className="h-3 w-3" /> Doğrulanmış
            </span>
          )}
        </div>
        <div className="absolute bottom-3 left-3 right-3">
          <h3 className="text-lg font-extrabold text-white drop-shadow">{brand.name}</h3>
          <p className="text-xs font-semibold text-white/85">{brand.category}</p>
        </div>
        {campaign && (
          <span className="absolute bottom-3 right-3 rounded-full bg-flame px-2.5 py-1 text-[11px] font-extrabold text-white">
            {campaign.discountType === "percent" ? `%${campaign.discountValue} indirim` : campaign.discountType === "free_delivery" ? "Ücretsiz teslimat" : `${campaign.discountValue} ₺ indirim`}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2.5 p-4">
        {nearestBranch ? (
          <>
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-bold leading-tight">{nearestBranch.branchName}</p>
                <p className="mt-0.5 flex items-center gap-1 text-xs text-ink-soft">
                  <MapPin className="h-3.5 w-3.5 shrink-0" />
                  {nearestBranch.districtName}
                  {nearestBranch.neighborhoodName ? ` / ${nearestBranch.neighborhoodName}` : ""}
                  {nearestBranch.distanceKm != null && ` · ${formatDistance(nearestBranch.distanceKm)}`}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {serving ? (
                <span className="rounded-full bg-leaf-soft px-2.5 py-1 text-[11px] font-bold text-leaf">
                  Adresine teslimat uygun
                </span>
              ) : (
                <span className="rounded-full bg-cream px-2.5 py-1 text-[11px] font-bold text-ink-soft">
                  Bu adrese teslimat kapsamı dışında
                </span>
              )}
              {nearestBranch.etaMinutes != null && serving && (
                <span className="flex items-center gap-1 rounded-full bg-cream px-2.5 py-1 text-[11px] font-bold text-ink-soft">
                  <Clock className="h-3 w-3" /> ~{nearestBranch.etaMinutes} dk
                </span>
              )}
              <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${open ? "bg-leaf-soft text-leaf" : "bg-red-50 text-red-600"}`}>
                {open ? "Siparişe açık" : "Şu an kapalı"}
              </span>
            </div>
          </>
        ) : (
          <p className="text-sm text-ink-soft">Bu bölgede aktif tedarikçi şube yok</p>
        )}

        <span className="mt-auto flex items-center gap-1.5 pt-1 text-sm font-extrabold text-flame">
          Mağazaya git
          <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
        </span>
      </div>
    </Link>
  );
}
