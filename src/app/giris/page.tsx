"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogIn, UserPlus, Loader2, Sparkles } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const res = await fetch(mode === "login" ? "/api/auth/login" : "/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password, phone }),
    });
    const data = await res.json();
    setLoading(false);
    if (res.ok) {
      router.push(data.role === "admin" ? "/admin" : data.role === "business" ? "/isletme" : "/");
      router.refresh();
    } else {
      setError(data.error ?? "Hata oluştu");
    }
  }

  const inputClass =
    "w-full rounded-2xl border border-line bg-paper px-4 py-3 text-sm font-semibold outline-none transition focus:border-flame";

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-14">
      <div className="rounded-[2rem] border border-line bg-white p-8 shadow-lift">
        <div className="flex items-center gap-2">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-flame font-extrabold text-white">D</span>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight">{mode === "login" ? "Tekrar hoş geldin" : "Çarşıya katıl"}</h1>
            <p className="text-xs text-ink-soft">DampingVar hesabınla devam et</p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-1 rounded-full bg-cream p-1">
          <button
            onClick={() => setMode("login")}
            className={`rounded-full py-2.5 text-sm font-extrabold transition ${mode === "login" ? "bg-white shadow-card text-ink" : "text-ink-soft"}`}
          >
            Giriş yap
          </button>
          <button
            onClick={() => setMode("register")}
            className={`rounded-full py-2.5 text-sm font-extrabold transition ${mode === "register" ? "bg-white shadow-card text-ink" : "text-ink-soft"}`}
          >
            Kayıt ol
          </button>
        </div>

        <form onSubmit={submit} className="mt-6 space-y-3">
          {mode === "register" && (
            <input className={inputClass} placeholder="Ad Soyad" value={name} onChange={(e) => setName(e.target.value)} required />
          )}
          <input className={inputClass} type="email" placeholder="E-posta" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <input className={inputClass} type="password" placeholder="Şifre" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} />
          {mode === "register" && (
            <input className={inputClass} placeholder="Telefon (isteğe bağlı)" value={phone} onChange={(e) => setPhone(e.target.value)} />
          )}
          {error && <p className="rounded-2xl bg-red-50 p-3 text-xs font-bold text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-flame px-5 py-3.5 text-sm font-extrabold text-white transition hover:bg-flame-dark disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : mode === "login" ? <LogIn className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
            {mode === "login" ? "Giriş yap" : "Hesap oluştur"}
          </button>
        </form>

        <div className="mt-6 rounded-2xl bg-cream p-4">
          <p className="flex items-center gap-1.5 text-xs font-extrabold text-ink">
            <Sparkles className="h-3.5 w-3.5 text-flame" /> Demo hesaplar
          </p>
          <ul className="mt-2 space-y-1 text-xs text-ink-soft">
            <li>Müşteri: demo@dampingvar.com / demo1234</li>
            <li>İşletme: isletme@dampingvar.com / isletme1234</li>
            <li>Admin: admin@dampingvar.com / admin1234</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
