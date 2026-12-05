import Link from "next/link";
import { MapPin, ShoppingBasket, User, Trophy, Store, Gamepad2, ListChecks, BadgePercent, Wallet, PackageSearch, ChevronDown } from "lucide-react";
import type { CurrentUser } from "@/lib/auth";
import type { SelectedLocation } from "@/lib/location";
import CartBadge from "./CartBadge";

const NAV = [
  { href: "/#carsi", label: "Çarşı", icon: Store },
  { href: "/#yakinimdaki", label: "Yakınımdaki Mağazalar", icon: MapPin },
  { href: "/ilceler-yarisiyor", label: "İlçeler Yarışıyor", icon: Trophy },
  { href: "/oyunlar", label: "Oyunlar", icon: Gamepad2 },
  { href: "/gorevler", label: "Görevler", icon: ListChecks },
  { href: "/kampanyalar", label: "Kampanyalar", icon: BadgePercent },
  { href: "/kazanclarim", label: "Kazançlarım", icon: Wallet },
  { href: "/siparislerim", label: "Siparişlerim", icon: PackageSearch },
];

export default function Header({ user, location }: { user: CurrentUser | null; location: SelectedLocation }) {
  const locationLabel = location.neighborhoodName
    ? `${location.districtName} / ${location.neighborhoodName}`
    : location.districtName
      ? `${location.provinceName} / ${location.districtName}`
      : location.provinceName ?? "Konum seç";

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-paper/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-flame font-extrabold text-white shadow-card">
            D
          </span>
          <span className="text-lg font-extrabold tracking-tight">
            Damping<span className="text-flame">Var</span>
          </span>
        </Link>

        <nav className="ml-2 hidden items-center gap-1 lg:flex">
          {NAV.map((item) => (
            <Link
              key={item.href + item.label}
              href={item.href}
              className="rounded-full px-3 py-2 text-[13px] font-semibold text-ink-soft transition hover:bg-cream hover:text-ink"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <Link
            href="/#konum"
            className="hidden items-center gap-1.5 rounded-full border border-line bg-white px-3 py-2 text-[13px] font-semibold text-ink shadow-card transition hover:border-flame sm:flex"
          >
            <MapPin className="h-4 w-4 text-flame" />
            <span className="max-w-[140px] truncate">{locationLabel}</span>
            <ChevronDown className="h-3.5 w-3.5 text-ink-soft" />
          </Link>

          <Link
            href="/sepet"
            className="relative grid h-10 w-10 place-items-center rounded-full border border-line bg-white text-ink shadow-card transition hover:border-flame"
            aria-label="Sepet"
          >
            <ShoppingBasket className="h-5 w-5" />
            <CartBadge />
          </Link>

          <Link
            href={user ? "/hesabim" : "/giris"}
            className="flex items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-[13px] font-bold text-white transition hover:bg-night-soft"
          >
            <User className="h-4 w-4" />
            <span className="hidden sm:inline">{user ? user.name.split(" ")[0] : "Giriş Yap"}</span>
          </Link>
        </div>
      </div>

      {/* Mobil navigasyon */}
      <nav className="scroll-thin flex gap-1 overflow-x-auto border-t border-line px-4 py-2 lg:hidden">
        {NAV.map((item) => (
          <Link
            key={item.href + item.label}
            href={item.href}
            className="shrink-0 rounded-full bg-cream px-3 py-1.5 text-xs font-semibold text-ink-soft"
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
