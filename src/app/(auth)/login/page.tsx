"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { STORE_PROFILE_DEFAULT } from "@/lib/site-settings-shared";
import { useSiteContent } from "@/hooks/use-site-content";

/**
 * Hanya izinkan path internal situs. Tanpa filter ini, `/login?callbackUrl=https://evil.com`
 * akan mengarahkan user ke domain lain tepat setelah login berhasil (open redirect).
 * `//host` dan `/\host` ditolak karena browser memperlakukannya sebagai protocol-relative URL.
 */
function safeDestination(value: string | null): string {
  if (!value) return "/";
  if (!value.startsWith("/")) return "/";
  if (value.startsWith("//") || value.startsWith("/\\")) return "/";
  return value;
}

function LoginForm() {
  const searchParams = useSearchParams();
  const rawDestination = searchParams.get("next") || searchParams.get("callbackUrl");
  const callbackUrl = safeDestination(rawDestination);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  // Jumlah produk diambil dari API publik supaya angka di layar bukan klaim manual.
  const [productCount, setProductCount] = useState<number | null>(null);
  // Jam layanan dari profil toko (API publik); default tampil selama fetch berjalan.
  const [hoursShort, setHoursShort] = useState(STORE_PROFILE_DEFAULT.hoursShort);
  // Teks panel pemasaran dari Pengaturan Situs (API publik).
  const site = useSiteContent();

  useEffect(() => {
    let cancelled = false;
    fetch("/api/products?limit=1")
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { pagination?: { total?: number } } | null) => {
        if (!cancelled && data?.pagination?.total) setProductCount(data.pagination.total);
      })
      .catch(() => {
        /* biarkan "—" tampil bila API gagal */
      });
    fetch("/api/site-profile")
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { profile?: { hoursShort?: string } } | null) => {
        if (!cancelled && data?.profile?.hoursShort) setHoursShort(data.profile.hoursShort);
      })
      .catch(() => {
        /* biarkan jam layanan default tampil bila API gagal */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Pemetaan error OAuth Google (dikirim callback sebagai `?error=`).
  const googleErrorMessages: Record<string, string> = {
    google_belum_dikonfigurasi: "Login Google belum dikonfigurasi di server.",
    google_dibatalkan: "Login Google dibatalkan.",
    google_gagal: "Gagal masuk dengan Google. Silakan coba lagi.",
    google_state_tidak_valid: "Sesi login Google kedaluwarsa. Silakan coba lagi.",
    google_email_belum_terverifikasi: "Email Google Anda belum terverifikasi.",
  };
  const errorParam = searchParams.get("error");
  const notice =
    searchParams.get("reset") === "true"
      ? "Password berhasil diperbarui. Silakan masuk dengan password baru Anda."
      : searchParams.get("registered") === "true"
        ? "Registrasi berhasil. Silakan masuk."
        : errorParam
          ? (googleErrorMessages[errorParam] ??
            "Link konfirmasi/reset tidak valid atau sudah kadaluarsa. Silakan coba lagi.")
          : "";



  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const payload = (await response.json().catch(() => null)) as
      | { error?: string; user?: { role?: string } }
      | null;

    if (!response.ok) {
      setError(payload?.error ?? "Email atau password salah");
      setLoading(false);
      return;
    }

    // Admin langsung ke panel; user biasa ke halaman tujuan atau beranda.
    const destination =
      !rawDestination && payload?.user?.role === "admin" ? "/admin" : callbackUrl;
    // Hard navigation supaya cookie sesi baru langsung dipakai server.
    window.location.replace(destination);
  };

  return (
    <main className="flex-1 flex flex-col lg:flex-row w-full min-h-screen">
      {/* Left Hero Section */}
      <section className="hidden lg:flex lg:w-1/2 xl:w-7/12 relative bg-gradient-to-br from-primary via-primary-fixed-900 to-primary-fixed-800 text-white p-12 xl:p-16 flex-col justify-between overflow-hidden">
        <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ backgroundImage: "radial-gradient(circle at 1px 1px, white 1px, transparent 0)", backgroundSize: "40px 40px" }} />
        <div className="absolute -top-32 -left-32 w-96 h-96 bg-primary/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-teal-500/20 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-2.5 text-white/80 hover:text-white text-sm font-medium transition-colors group">
            <Icon name="arrow_back" size={16} className="transition-transform group-hover:-translate-x-1" />
            Kembali ke Beranda
          </Link>
          <div className="bg-white/10 backdrop-blur-md border border-white/20 px-3.5 py-1.5 rounded-full text-xs font-medium text-primary-fixed-dim flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            {site.authStatusBadge}
          </div>
        </div>

        <div className="relative z-10 max-w-xl my-auto py-12">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 text-primary-fixed-dim text-xs font-semibold uppercase tracking-wider mb-6 border border-white/15">
            <Icon name="eco" size={14} />
            {site.authBadge}
          </div>
          <h1 className="text-3xl xl:text-4xl 2xl:text-5xl font-extrabold tracking-tight text-white leading-tight mb-5">
            {site.authHeadline}
          </h1>
          <p className="text-slate-300 text-base xl:text-lg leading-relaxed mb-8">
            {site.authSubtitle}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
            <div className="bg-white/5 backdrop-blur-sm border border-white/10 p-4 rounded-xl flex items-start gap-3">
              <div className="p-2 bg-primary/20 text-primary-fixed-dim rounded-lg shrink-0">
                <Icon name="water_drop" size={20} />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-white">{site.authFeature1Title}</h2>
                <p className="text-xs text-slate-300 mt-0.5">{site.authFeature1Desc}</p>
              </div>
            </div>
            <div className="bg-white/5 backdrop-blur-sm border border-white/10 p-4 rounded-xl flex items-start gap-3">
              <div className="p-2 bg-primary/20 text-primary-fixed-dim rounded-lg shrink-0">
                <Icon name="menu_book" size={20} />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-white">{site.authFeature2Title}</h2>
                <p className="text-xs text-slate-300 mt-0.5">{site.authFeature2Desc}</p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-8 pt-4 border-t border-white/10">
            <div>
              <div className="text-2xl font-bold text-white tracking-tight">{productCount ? `${productCount}+` : "—"}</div>
              <div className="text-xs text-primary-fixed-dim/80">Produk Siap Kirim</div>
            </div>
            <div className="h-8 w-px bg-white/15" />
            <div>
              <div className="text-2xl font-bold text-white tracking-tight">{site.authReach}</div>
              <div className="text-xs text-primary-fixed-dim/80">Jangkauan Distribusi</div>
            </div>
            <div className="h-8 w-px bg-white/15" />
            <div>
              <div className="text-2xl font-bold text-white tracking-tight">{hoursShort}</div>
              <div className="text-xs text-primary-fixed-dim/80">Jam Layanan</div>
            </div>
          </div>
        </div>

        <div className="relative z-10 text-xs text-white/50 flex items-center justify-between">
          <p>&copy; {new Date().getFullYear()} JagoFarm Agro Nusantara. Hak Cipta Dilindungi.</p>
          <div className="flex gap-4">
            <Link href="/privacy-policy" className="hover:text-white transition-colors">Privasi</Link>
            <Link href="/terms" className="hover:text-white transition-colors">Ketentuan</Link>
          </div>
        </div>
      </section>

      {/* Right Auth Section */}
      <section className="flex-1 flex flex-col justify-center items-center px-6 py-12 lg:px-12 xl:px-20 bg-white">
        <div className="w-full max-w-md mx-auto">
          {/* Mobile back link */}
          <div className="lg:hidden mb-6 flex justify-between items-center">
            <Link href="/" className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-primary font-medium">
              <Icon name="arrow_back" size={14} />
              Kembali ke Beranda
            </Link>
            <span className="text-xs font-medium text-primary bg-surface-container-low px-2 py-0.5 rounded-full border border-outline-variant">
              JagoFarm v3.2
            </span>
          </div>

          {/* Brand Header */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-primary text-white shadow-md shadow-primary/20 mb-4 ring-4 ring-emerald-50">
              <Icon name="eco" size={28} />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Masuk ke JagoFarm</h2>
            <p className="text-sm text-slate-500 mt-1.5">
              Belum punya akun?{" "}
              <Link href="/register" className="text-primary font-semibold hover:underline">Daftar sekarang</Link>
            </p>
          </div>

          {notice && (
            <div className="mb-4 bg-surface-container-low text-primary text-sm p-3 rounded-xl border border-outline-variant">{notice}</div>
          )}
          {error && (
            <div className="mb-4 bg-red-50 text-red-600 text-sm p-3 rounded-xl border border-red-200">{error}</div>
          )}

          <div className="space-y-4">
            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="login-email" className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">Email</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Icon name="email" size={20} />
                  </div>
                  <input
                    id="login-email"
                    type="email"
                    placeholder="nama@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-colors"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="login-password" className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">Password</label>
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Icon name="lock" size={20} />
                  </div>
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Masukkan password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="w-full pl-11 pr-11 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
                    aria-pressed={showPassword}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
                  >
                    <Icon name={showPassword ? "visibility_off" : "visibility"} size={20} />
                  </button>
                </div>
              </div>

              <div className="flex justify-end pt-1">
                <Link href="/forgot-password" className="text-xs font-semibold text-primary hover:underline">
                  Lupa password?
                </Link>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-primary hover:bg-primary-container active:bg-emerald-950 text-white font-semibold text-sm transition-all shadow-md shadow-primary/20 hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary disabled:opacity-60"
              >
                <span>{loading ? "Masuk..." : "Masuk ke Akun"}</span>
                {!loading && <Icon name="arrow_forward" size={16} />}
              </button>
            </form>

            <div className="relative py-1">
              <div className="absolute inset-0 flex items-center" aria-hidden="true">
                <div className="w-full border-t border-slate-200" />
              </div>
              <div className="relative flex justify-center">
                <span className="bg-white px-3 text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  atau
                </span>
              </div>
            </div>

            <a
              href="/api/auth/google"
              className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary"
            >
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82Z" />
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09A11.99 11.99 0 0 0 12 24Z" />
                <path fill="#FBBC05" d="M5.27 14.29a7.2 7.2 0 0 1 0-4.58V6.62H1.29a12 12 0 0 0 0 10.76l3.98-3.09Z" />
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.7 0 3.99 2.47 1.29 6.62l3.98 3.09C6.22 6.86 8.87 4.75 12 4.75Z" />
              </svg>
              <span>Masuk dengan Google</span>
            </a>
          </div>

          {/* Trust Badges */}
          <div className="mt-8 pt-6 border-t border-slate-100 flex flex-col items-center justify-center text-center">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Icon name="verified_user" size={16} className="text-primary shrink-0" />
              <span>Dilindungi enkripsi SSL 256-bit &bull; JagoFarm Ecosystem</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-2">
              Dengan masuk, Anda menyetujui Ketentuan Layanan & Kebijakan Privasi JagoFarm.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="animate-pulse w-full min-h-screen bg-surface-container" />}>
      <LoginForm />
    </Suspense>
  );
}