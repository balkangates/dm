import Link from "next/link";
import type { SelectedLocation } from "@/lib/location";

export default function Footer({ location }: { location: SelectedLocation }) {
  return (
    <footer className="mt-20 border-t border-line bg-night text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-flame font-extrabold text-white">D</span>
            <span className="text-lg font-extrabold tracking-tight">
              Damping<span className="text-flame">Var</span>
            </span>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-white/60">
            Konum bazlı dijital çarşı. Gerçek işletmeler, sanal markalar, kurye ağı ve ilçeler arası oyunlar tek platformda.
          </p>
          {location.districtName && (
            <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/80">
              Bölgen: {location.provinceName} / {location.districtName}
              {location.neighborhoodName ? ` / ${location.neighborhoodName}` : ""}
            </p>
          )}
        </div>

        <div>
          <h4 className="text-sm font-bold uppercase tracking-wider text-white/50">Çarşı</h4>
          <ul className="mt-4 space-y-2.5 text-sm text-white/75">
            <li><Link href="/#carsi" className="hover:text-white">DampingVar Caddesi</Link></li>
            <li><Link href="/#yakinimdaki" className="hover:text-white">Yakınımdaki Mağazalar</Link></li>
            <li><Link href="/kampanyalar" className="hover:text-white">Kampanyalar</Link></li>
            <li><Link href="/siparislerim" className="hover:text-white">Sipariş Takibi</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-bold uppercase tracking-wider text-white/50">Oyun &amp; Kazanç</h4>
          <ul className="mt-4 space-y-2.5 text-sm text-white/75">
            <li><Link href="/ilceler-yarisiyor" className="hover:text-white">İlçeler Yarışıyor</Link></li>
            <li><Link href="/oyunlar" className="hover:text-white">Oyunlar</Link></li>
            <li><Link href="/gorevler" className="hover:text-white">Görevler</Link></li>
            <li><Link href="/kazanclarim" className="hover:text-white">Kazançlarım</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-bold uppercase tracking-wider text-white/50">Kurumsal</h4>
          <ul className="mt-4 space-y-2.5 text-sm text-white/75">
            <li><Link href="/isletme" className="hover:text-white">İşletme Paneli</Link></li>
            <li><Link href="/admin" className="hover:text-white">Admin Paneli</Link></li>
            <li><Link href="/hesabim" className="hover:text-white">Hesabım</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-5 text-center text-xs text-white/40">
        DampingVar prototip sürümü — gösterilen işletme, puan ve yarışma verileri prototip amaçlıdır.
      </div>
    </footer>
  );
}
