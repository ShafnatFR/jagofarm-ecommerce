"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";

type Status = "ready" | "invalid" | "done";

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#FAFBFB]" />}>
      <ResetPasswordForm />
    </Suspense>
  );
}

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  // Token reset dibawa di query string link email: /reset-password?token=...
  const token = searchParams.get("token") ?? "";
  // Status awal diturunkan langsung dari URL (tanpa setState di effect) supaya
  // tidak ada render berantai; hasil submit menimpanya lewat `outcome`.
  const [outcome, setOutcome] = useState<"none" | "invalid" | "done">("none");
  const status: Status = outcome === "none" ? (token ? "ready" : "invalid") : outcome;
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [countdown, setCountdown] = useState(0);

  useEffect(() => {
    if (status !== "done") return;
    if (countdown <= 0) {
      router.push("/login?reset=true");
      return;
    }
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [status, countdown, router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (password.length < 8) { setError("Password minimal 8 karakter"); return; }
    if (password !== confirmPassword) { setError("Konfirmasi password tidak cocok"); return; }

    setLoading(true);
    const response = await fetch("/api/auth/reset-password", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token, password }),
    });
    const payload = (await response.json().catch(() => null)) as { error?: string } | null;

    if (response.status === 410) {
      setOutcome("invalid");
      setLoading(false);
      return;
    }
    if (!response.ok) {
      setError(payload?.error ?? "Gagal memperbarui password");
      setLoading(false);
      return;
    }

    setOutcome("done");
    setLoading(false);
    setCountdown(3);
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FAFBFB] px-4">
      <Card className="w-full max-w-md border-outline-variant shadow-md">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <div className="w-12 h-12 bg-primary rounded-xl flex items-center justify-center">
              <Icon name="eco" size={28} filled className="text-emerald-200" />
            </div>
          </div>
          <CardTitle className="text-2xl">Atur Ulang Password</CardTitle>
          <CardDescription>
            {status === "done" ? "Password Anda sudah diperbarui." : "Masukkan password baru untuk akun JagoFarm Anda."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {status === "invalid" && (
            <div className="text-center space-y-4">
              <div className="flex justify-center"><Icon name="error" size={64} className="text-red-500" /></div>
              <p className="text-sm text-on-surface-variant">Link tidak valid atau kadaluarsa. Silakan minta tautan reset password baru.</p>
              <Link href="/forgot-password"><Button className="w-full">Minta Link Baru</Button></Link>
              <Link href="/login" className="flex items-center justify-center gap-1 text-sm text-primary hover:underline">Kembali ke Login</Link>
            </div>
          )}

          {status === "done" && (
            <div className="text-center space-y-4">
              <div className="flex justify-center"><Icon name="check_circle" size={64} className="text-primary" /></div>
              <p className="text-sm text-on-surface-variant">Password berhasil diperbarui. Mengarahkan Anda ke halaman masuk dalam {countdown}...</p>
              <Link href="/login?reset=true"><Button variant="secondary" className="w-full">Masuk sekarang</Button></Link>
            </div>
          )}

          {status === "ready" && (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && <div className="bg-red-50 text-red-600 text-sm p-3 rounded-lg">{error}</div>}
              <div>
                <label className="text-sm font-medium mb-1.5 block">Password Baru</label>
                <Input type="password" placeholder="Minimal 8 karakter" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} />
              </div>
              <div>
                <label className="text-sm font-medium mb-1.5 block">Konfirmasi Password Baru</label>
                <Input type="password" placeholder="Ulangi password baru" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required minLength={8} />
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Menyimpan..." : "Simpan Password Baru"}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
