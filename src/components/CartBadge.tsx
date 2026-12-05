"use client";

import { useCart } from "./CartProvider";

export default function CartBadge() {
  const { count } = useCart();
  if (count === 0) return null;
  return (
    <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-flame px-1 text-[11px] font-extrabold text-white">
      {count}
    </span>
  );
}
