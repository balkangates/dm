"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, PlayCircle } from "lucide-react";

export default function AdvanceOrderButton({ orderId, nextLabel }: { orderId: number; nextLabel: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        disabled={loading}
        onClick={async () => {
          setLoading(true);
          setError(null);
          const res = await fetch(`/api/orders/${orderId}/advance`, { method: "POST" });
          const data = await res.json();
          setLoading(false);
          if (res.ok) router.refresh();
          else setError(data.error ?? "Hata oluştu");
        }}
        className="flex items-center gap-1.5 rounded-full bg-ink px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-night-soft disabled:opacity-60"
      >
        {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <PlayCircle className="h-3.5 w-3.5" />}
        {nextLabel}
      </button>
      {error && <span className="text-[11px] font-semibold text-red-600">{error}</span>}
    </div>
  );
}
