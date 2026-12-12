# Audit latar (glow `body::before`) — /products dan halaman panjang

Tanggal: 2026-12-09. Repo: `C:\Users\shafnats\Development\jagofarm-ecommerce`. Live: https://e-commerce.jagofarm.dev.

## Verdict: SUDAH TERTUTUP (bukan lagi sumber seam/banding), dengan satu catatan deploy

Masalah awal ("background putus di halaman panjang") punya dua penyebab dan keduanya sudah dihilangkan:

| # | Penyebab | Bukti | Status |
|---|---|---|---|
| 1 | Glow dipasang sebagai `background` pada `body` → tinggi gradient mengikuti dokumen, berhenti di satu titik | `src/app/globals.css:189-219` sekarang `body` hanya `background-color`; glow pindah ke `body::before` `position: fixed; inset: 0` | Tertutup |
| 2 | Ukuran kotak gradient memotong alpha yang belum 0 (gradient default `farthest-corner` lebih besar dari kotak) → tepi keras | `src/app/globals.css:206-218` radius eksplisit `circle 28rem`, `background-size`/`background-repeat` dihapus; stop 100% transparan jatuh tepat di radius | Tertutup |

Banding 8-bit: 6 stop pada radius 512 px (gelap `32rem`, `src/app/globals.css:337-345`) → perubahan alpha ≈ 0.025–0.033 per segmen ≈ 80–120 px, jauh di atas 1 level 8-bit (0.0039), jadi tidak ada garis tangga. Mode terang `28rem` sama polanya.

## Elemen latar lain yang diperiksa

| Severity | File:line | Temuan | Bukti | Saran |
|---|---|---|---|---|
| info | `src/app/(shop)/account/layout.tsx:18` | `min-h-screen bg-background` opaque menutupi glow di seluruh halaman akun | gradient hanya dekoratif; konten akun butuh latar rata | biarkan (bukan seam) |
| info | `src/app/admin/layout.tsx:208,217,239` | `h-screen bg-background` (shell admin, bukan halaman panjang yang bisa scroll sepanjang dokumen) | area scroll ada di dalam panel, bukan document | biarkan |
| info | `src/app/(auth)/register/page.tsx:97` | `min-h-screen bg-background` | formulir 1 layar | biarkan |
| low | `src/app/(shop)/products/[slug]/product-detail-view.tsx:458` | `bg-background min-h-screen` → glow mati di halaman detail produk | opaque | biarkan; konsisten dengan halaman akun |
| low | `src/app/forgot-password/page.tsx:49` | gradient `fixed ... h-96 max-w-7xl blur-3xl from-primary-fixed-100/40 via-transparent` | berakhir transparan + blur, tidak memotong | biarkan |

Tidak ada halaman lain yang melukis gradient selebar dokumen. `src/app/(shop)/page.tsx:70,298`, `src/app/(shop)/products/page.tsx:335`, `src/app/(shop)/cart/page.tsx:232,282,304`, `src/app/components/home/hero-product-carousel.tsx:65` semuanya gradient di dalam kartu/section ber-radius (`rounded-*`, `overflow-hidden`), jadi tidak bisa memunculkan sambungan selebar layar.

## Stacking context

`body::before` = `position: fixed; inset: 0; z-index: -1`. `html` (`src/app/layout.tsx`) tidak punya `background` maupun `transform/filter/will-change`, `Providers` (`src/app/providers.tsx`) hanya fragment → tidak ada stacking context yang menutupi pseudo-element. `background-color` body dipropagasi ke canvas, dilukis di bawah pseudo-element, jadi glow tetap tampak. `pointer-events: none` membuat area glow tidak menelan klik (form login, tombol carousel).

## Catatan deploy (satu-satunya alasan masih "belum tertutup" secara visual)

Build yang LIVE masih versi lama: stylesheet `/ /_next/static/css/a3da5877f5e53378.css` memuat
`body:before{...radial-gradient(28rem at 8% 4%, ...)}` (tanpa keyword `circle`).
HEAD repo sudah `radial-gradient(circle 28rem at 8% 4%, ...)` (`src/app/globals.css:212`, `:338`).
Artinya perbaikan radius eksplisit belum terkirim: perlu `npm run build` + rebuild image + `up -d`.

Verifikasi setelah deploy: style yang tampil harus memuat `circle 28rem` dan `circle 32rem`, bukan `28rem at 8% 4%`.

## Jebakan deploy yang ditemukan sesi ini

1. `next build` orphan memegang `.next/lock` → tunggu `pgrep -f 'next build'` sebelum build.
2. `up -d --force-recreate` kadang bentrok nama container `<id>_jagofarm-shop` → `docker rm -f` sisa container lalu `up -d`.
3. `env_file` dibaca saat container dibuat → ubah `.env` wajib `--force-recreate`.
