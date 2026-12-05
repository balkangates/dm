"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Check, Loader2, Sparkles } from "lucide-react";
import { useCart } from "./CartProvider";

export function AddToCartButton({
  productId, brandId, brandSlug, brandName, productName, price, image, branchId, branchName,
}: {
  productId: number; brandId: number; brandSlug: string; brandName: string;
  productName: string; price: number; image: string; branchId: number | null; branchName: string | null;
}) {
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);

  return (
    <button
      onClick={() => {
        addItem({ productId, brandId, brandSlug, brandName, productName, price, image, branchId, branchName });
        setAdded(true);
        setTimeout(() => setAdded(false), 1500);
      }}
      className={`flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-extrabold transition ${
        added ? "bg-leaf text-white" : "bg-flame text-white hover:bg-flame-dark"
      }`}
    >
      {added ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
      {added ? "Eklendi" : "Sepete ekle"}
    </button>
  );
}

export function TaskCompleteButton({ taskId, rewardPoints, completed }: { taskId: number; rewardPoints: number; completed: boolean }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(completed);
  const [error, setError] = useState<string | null>(null);

  if (done) {
    return (
      <span className="flex items-center gap-1.5 rounded-full bg-leaf-soft px-3.5 py-2 text-xs font-extrabold text-leaf">
        <Check className="h-3.5 w-3.5" /> Tamamlandı
      </span>
    );
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        disabled={loading}
        onClick={async () => {
          setLoading(true);
          setError(null);
          const res = await fetch(`/api/tasks/${taskId}/complete`, { method: "POST" });
          const data = await res.json();
          setLoading(false);
          if (res.ok) {
            setDone(true);
            router.refresh();
          } else {
            setError(data.error ?? "Hata oluştu");
          }
        }}
        className="flex items-center gap-1.5 rounded-full bg-ink px-3.5 py-2 text-xs font-extrabold text-white transition hover:bg-night-soft disabled:opacity-60"
      >
        {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
        Görevi tamamla · +{rewardPoints} puan
      </button>
      {error && <span className="text-[11px] font-semibold text-red-600">{error}</span>}
    </div>
  );
}

export function GameJoinButton({ gameId, rewardPoints, joined }: { gameId: number; rewardPoints: number; joined: boolean }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(joined);
  const [error, setError] = useState<string | null>(null);

  if (done) {
    return (
      <span className="flex items-center gap-1.5 rounded-full bg-leaf-soft px-3.5 py-2 text-xs font-extrabold text-leaf">
        <Check className="h-3.5 w-3.5" /> Katıldın
      </span>
    );
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        disabled={loading}
        onClick={async () => {
          setLoading(true);
          setError(null);
          const res = await fetch(`/api/games/${gameId}/join`, { method: "POST" });
          const data = await res.json();
          setLoading(false);
          if (res.ok) {
            setDone(true);
            router.refresh();
          } else {
            setError(data.error ?? "Hata oluştu");
          }
        }}
        className="flex items-center gap-1.5 rounded-full bg-flame px-3.5 py-2 text-xs font-extrabold text-white transition hover:bg-flame-dark disabled:opacity-60"
      >
        {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
        Katıl · +{rewardPoints} puan
      </button>
      {error && <span className="text-[11px] font-semibold text-red-600">{error}</span>}
    </div>
  );
}
