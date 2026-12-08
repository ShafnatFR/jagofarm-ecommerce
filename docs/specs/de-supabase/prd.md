# PRD — Lepas Supabase, Full VPS (Auth Lokal + Storage Lokal)

- **Repo**: `ShafnatFR/jagofarm-ecommerce` (Next.js 14, Prisma, Postgres lokal `jagofarm_shop`)
- **Lingkungan**: VPS2 43.134.225.201, container `jagofarm-shop`, DB di `jagofarm-prod-database-1`
- **Status**: planned
- **Tanggal**: 2026-12-19
- **Pemilik keputusan**: user (ShafnatFR)

## 1. Ringkasan

E-commerce produksi masih bergantung pada Supabase untuk **dua** hal saja:

1. **Auth** — login/register/reset password lewat `@supabase/ssr`; 9 baris `users` menyimpan `supabase_id` sebagai kunci sesi (`src/lib/auth.ts:56-58`).
2. **Storage** — unggah gambar produk/ulasan/avatar ke bucket publik `product-images` (`src/app/api/admin/upload/route.ts:31`, `src/app/api/reviews/upload/route.ts`, `src/app/api/user/avatar/route.ts`).

Database utama sudah lama tidak di Supabase: Prisma menulis ke `postgresql://pilot@database:5432/jagofarm_shop` (env `DATABASE_URL`). `DIRECT_URL` masih menunjuk pooler Supabase, sisa kebiasaan lama.

Akibatnya produksi punya ketergantungan eksternal yang tidak perlu: kalau proyek Supabase di-suspend, **tidak ada satu pun user bisa login**, dan gambar produk hilang.

Sasaran: seluruh aplikasi berjalan hanya di VPS (Postgres lokal + filesystem lokal), tanpa mengubah dashboard IoT (`adbayu/Dashboard_TA`).

## 2. Tujuan & non-tujuan

### 2.1 Tujuan
- Login/register/logout/reset password berjalan tanpa Supabase, kredensial di tabel `users` milik shop.
- File unggahan tersimpan di volume Docker VPS, disajikan aplikasi sendiri.
- Semua user lama tetap bisa masuk setelah diberi cara menetapkan password.
- Gambar produk lama dipindahkan ke storage lokal, tidak ada hotlink Supabase.

### 2.2 Non-tujuan (tegas)
- **Tidak** menyatukan database shop dengan database dashboard IoT (`jagofarm`). Dua database tetap terpisah (keputusan user 2026-12-19).
- **Tidak** mengubah repo dashboard (`adbayu/Dashboard_TA`).
- **Tidak** menambah penyedia OAuth baru. Login Google hilang pada rilis ini (boleh dikembalikan nanti lewat dashboard sebagai IdP).
- **Tidak** mengubah alur bisnis (katalog, keranjang, checkout, Midtrans, RajaOngkir, poin, referral).
- **Tidak** memasang S3/MinIO. Filesystem + volume Docker cukup untuk 3 gambar saat ini.
- **Tidak** menghapus proyek Supabase di sisi cloud (keputusan terpisah, setelah rilis terbukti).

## 3. Konstitusi (tidak boleh dilanggar)

- C-1 Data user tidak boleh hilang: dump `jagofarm_shop` wajib ada sebelum migrasi apa pun.
- C-2 Password tidak pernah disimpan/di-log plaintext; tidak ada password default yang dibagikan.
- C-3 Tidak ada endpoint auth yang melempar detail internal (pesan gagal login generik).
- C-4 Perubahan harus lolos `npm run build` dan `npm run lint` di VPS sebelum `up -d`.
- C-5 Tidak ada rahasia baru yang di-commit (`.env` tidak masuk git).
- C-6 Satu sumber kebenaran password per user: kolom `users.password_hash`.

## 4. Persona

- **P-1 Pembeli** — daftar/login, unggah avatar & foto ulasan.
- **P-2 Admin toko** — login, unggah gambar produk, moderasi.
- **P-3 Operator** — menjalankan deploy, memulihkan backup, memberi akses ke user lama.

## 5. Kebutuhan fungsional

### REQ-001 — Login lokal
**Given** user terdaftar dengan `password_hash` terisi
**When** ia mengirim email + password ke `POST /api/auth/login`
**Then** server memverifikasi hash, membuat sesi cookie `jf_session` (HMAC-SHA256, `httpOnly`, `secure`, `sameSite=lax`, 7 hari), dan mengembalikan data user (`id, email, name, role`).
**And** password salah atau email tidak ada → `401` dengan pesan generik "Email atau password salah".

### REQ-002 — Verifikasi dua format hash (tanpa memaksa reset)
**Given** `password_hash` lama berformat bcrypt (`$2b$12$`, 60 karakter) seperti `admin@jagofarm.id` dan `customer@test.com`
**When** user login
**Then** server memverifikasi dengan bcrypt (`bcryptjs`, sudah ada di dependensi) dan **tetap** mengizinkan masuk.
**And** hash baru ditulis dalam format scrypt `saltHex:keyHex` (N=131072, r=8, p=1, keylen 64) — format yang sama dengan `jagofarm.users` dashboard (`server/features/masuk/security.ts:34-38`) agar kelak identitas bisa disatukan tanpa reset password massal.

### REQ-003 — Register lokal
**Given** pengunjung mengisi nama, email, password (min 8)
**When** `POST /api/auth/register`
**Then** baris `users` dibuat (`role=customer`, `password_hash` scrypt), keranjang dibuat, `referralCode` opsional dicatat, dan user langsung login (cookie sesi diset).
**And** email sudah terdaftar → `409` "Email sudah terdaftar".
**And** `supabase_id` tidak lagi diisi.

### REQ-004 — Logout
**When** `POST /api/auth/logout`
**Then** cookie `jf_session` dihapus (`Max-Age=0`) dan user diarahkan ke `/`.

### REQ-005 — Lupa & reset password tanpa Supabase
**Given** user menekan "Lupa password"
**When** `POST /api/auth/forgot-password` dengan email
**Then** selalu balas pesan generik (tidak membocorkan keberadaan akun); bila email terdaftar, buat token acak 32 byte, simpan **hash**-nya di tabel `password_resets` (`user_id`, `token_hash`, `expires_at` = +60 menit), kirim tautan `https://e-commerce.jagofarm.dev/reset-password?token=...` lewat `src/lib/email.ts` (Resend, `RESEND_API_KEY` sudah ada).
**And** `POST /api/auth/reset-password` dengan `{token, password}` memvalidasi token (belum dipakai, belum kedaluwarsa), menulis hash baru, menandai token `used_at`, dan menghapus semua sesi lain (naikkan `session_version` user).

### REQ-006 — Sesi menggantikan Supabase session
- `src/lib/auth.ts` membaca cookie `jf_session`, memverifikasi HMAC + masa berlaku, lalu memuat user dari Prisma. `getCurrentUser`, `requireAuth`, `requireAdmin*` tetap dengan tanda tangan sama agar 40+ pemanggil tidak berubah.
- `src/proxy.ts` memakai pemeriksaan cookie yang sama (tanpa Supabase client) dan tetap me-refresh cookie bila < 1 hari tersisa.
- `src/lib/supabase/{client,server,middleware}.ts`, `src/app/auth/callback/route.ts`, `src/app/auth/signout/route.ts` dihapus; halaman yang mengimpor `@/lib/supabase/*` diganti memakai props server atau `fetch` ke `/api/auth/*`.
- Sesi Supabase lama otomatis tidak berlaku; user diminta login sekali.

### REQ-007 — Storage lokal untuk unggahan
**Given** admin mengunggah gambar produk (maks 5 MB, `jpg/png/webp/avif`)
**When** `POST /api/admin/upload`
**Then** file ditulis ke `UPLOAD_DIR` (`/app/uploads` di container, volume Docker `jagofarm_shop_uploads`), nama `products/<timestamp>-<uuid>.<ext>`, dan respons `{ url: "/api/uploads/products/..." }` — bentuk respons sama seperti sekarang agar `image-uploader.tsx` tidak berubah.
**And** `GET /api/uploads/[...path]` menyajikan file dengan content-type benar, `Cache-Control: public, max-age=31536000, immutable`, dan menolak path traversal (`..`).
**And** unggahan ulasan (`reviews/upload`) dan avatar (`user/avatar`) memakai helper yang sama; avatar lama dihapus saat diganti (idempoten, gagal hapus tidak menggagalkan request).

### REQ-008 — Migrasi 3 gambar produk
**Given** 3 baris `product_images` menunjuk `https://olwexymkevbllhyutnfj.supabase.co/storage/v1/object/public/product-images/products/<file>` (bucket publik, HTTP 200, ±1,3 MB per file)
**When** skrip migrasi dijalankan
**Then** ketiga file diunduh ke `uploads/products/`, kolom `product_images.url` diperbarui menjadi `/api/uploads/products/<file>`, dan file asli diverifikasi ukurannya sama.
**And** `next.config.ts` tidak lagi memerlukan `remotePatterns` Supabase (boleh tetap ada untuk domain lain yang sah).

### REQ-009 — Akses untuk 9 user lama
**Given** 9 baris `users`, 2 punya hash bcrypt dan 7 hanya `supabase_id` (tanpa password)
**When** migrasi user dijalankan
**Then** 7 user tersebut mendapat baris `password_resets` (token 7 hari) dan email "atur password" dikirim via Resend; tautan juga dicatat ke file `docs/specs/de-supabase/invite-links.txt` (berisi token, bukan password) untuk dikirim manual bila email gagal.
**And** kolom `supabase_id` **tidak dihapus** (nullable, dibiarkan sebagai jejak audit), tetapi tidak lagi dibaca kode.

### REQ-010 — Lepas dependensi & konfigurasi Supabase
**Then** `@supabase/ssr` dan `@supabase/supabase-js` dihapus dari `package.json`, `package-lock.json` diperbarui; env `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_STORAGE_BUCKET`, `DIRECT_URL` dihapus dari `.env` produksi, `.env.example`, dan `.env.example; env baru `SESSION_SECRET` (32 byte hex) dan `UPLOAD_DIR` ditambahkan.
**And** `grep -ri supabase src prisma` → 0 hasil (`prisma/migrations/*` lama boleh tetap, itu riwayat).

## 6. Kebutuhan non-fungsional

- **NFR-001 Keamanan sesi**: HMAC-SHA256 atas payload `{uid, exp, v}` dengan `SESSION_SECRET`; cookie `httpOnly`+`secure`+`sameSite=lax`; tidak ada token di localStorage.
- **NFR-002 Anti brute force**: batasi login 5 percobaan / 15 menit per (IP + email) dengan respons `429`; scrypt dibatasi maksimal 4 hash paralel (antrean 32) seperti `server/features/masuk/security.ts:26-32` agar CPU 2 vCPU tidak habis.
- **NFR-003 Kinerja**: login (scrypt N=131072) ≤ 600 ms di VPS; halaman biasa tidak terpengaruh (verifikasi HMAC < 1 ms).
- **NFR-004 Kompatibilitas data**: skema Prisma hanya bertambah (`password_resets`, `users.session_version`); tidak ada kolom yang dihapus.
- **NFR-005 Operasional**: unggahan bertahan setelah `docker compose down/up` (named volume), ikut masuk backup harian.
- **NFR-006 Rollback**: `git revert` + `up -d` kembali ke versi Supabase selama `.env` lama disimpan di `C:\backup`.
- **NFR-007 Aksesibilitas**: form login/register tetap punya label, pesan error terhubung `aria-describedby`, dan status fokus terlihat (mewarisi komponen yang ada).

## 7. Edge case

| # | Kondisi | Perlakuan |
|---|---|---|
| E-1 | User masih punya cookie Supabase | dianggap belum login; halaman login menampilkan pesan "Sesi lama berakhir, silakan masuk lagi" bila cookie `sb-*` terdeteksi |
| E-2 | 2 user lama dengan hash bcrypt | tetap bisa login (REQ-002); hash di-upgrade ke scrypt saat login berhasil berikutnya |
| E-3 | 7 user tanpa password | token reset (REQ-009); tidak diberi password default |
| E-4 | Email Resend gagal / domain belum terverifikasi | tautan tetap ditulis ke `invite-links.txt`, endpoint tetap balas pesan generik |
| E-5 | File unggahan > 5 MB atau MIME bukan gambar | `400` dengan pesan yang sudah ada sekarang |
| E-6 | Volume `uploads` belum ada | dibuat saat start (`mkdir -p`), gagal tulis → `500` dan log jelas |
| E-7 | Path traversal `GET /api/uploads/../../etc/passwd` | `400`; path di-`path.resolve` dan wajib berada di dalam `UPLOAD_DIR` |
| E-8 | SESSION_SECRET kosong | aplikasi menolak start dengan pesan eksplisit (fail fast), bukan memakai nilai default |
| E-9 | Pengguna membuka tautan reset 2× | percobaan kedua `410` "Tautan sudah dipakai" |
| E-10 | Login Google diklik | tombol/flow dihapus; tidak ada tautan mati |
| E-11 | `DIRECT_URL` dihapus padahal dipakai `prisma migrate` | `prisma migrate deploy` dijalankan dengan `DATABASE_URL` (tanpa `directUrl` di schema) |
| E-12 | Container jalan sebagai user non-root | `UPLOAD_DIR` dimiliki UID container; di-`chown` saat build/deploy |
| E-13 | 2 request login bersamaan dari IP sama | rate limit + antrean scrypt; tidak ada CPU starvation |
| E-14 | Admin mengunggah gambar saat disk VPS penuh (8 GB bebas) | `503` + log; tidak menulis file setengah jadi (tulis `.tmp` lalu rename) |

## 8. Asumsi

- **A-1** Bucket Supabase tetap publik sampai migrasi gambar selesai (terbukti HTTP 200 tanpa kredensial).
- **A-2** Semua user produksi memang berhak punya password lokal (tidak ada akun khusus OAuth-only yang harus dipertahankan). Bila ada, mereka ikut alur reset.
- **A-3** Resend + domain pengirim sudah terverifikasi (`EMAIL_FROM`, `RESEND_API_KEY` ada di env).
- **A-4** Volume Docker boleh ditambah pada compose yang ada (`compose.shop.yaml`) tanpa menyentuh container lain.
- **A-5** Tidak ada integrasi lain yang membaca cookie Supabase (dashboard tidak).

## 9. Pertanyaan terbuka

- **OQ-1** Setelah rilis stabil, proyek Supabase dihapus atau disimpan sebagai arsip? (default: arsip 30 hari)
- **OQ-2** Login Google dikembalikan lewat dashboard sebagai IdP? (default: tidak, sampai ada permintaan)
- **OQ-3** Batas ukuran total `uploads` sebelum pindah ke MinIO? (usulan: 5 GB)
- **OQ-4** 2FA admin (`users.totp_*` sudah ada) diaktifkan bersamaan? (default: tidak, terpisah)

## 10. Metrik keberhasilan

- **SM-1** `grep -ri supabase src` → 0 hasil; `npm ls @supabase/ssr @supabase/supabase-js` → kosong.
- **SM-2** Login `superadmin@jagofarm.id` sukses lewat auth lokal; `/admin` dapat diakses.
- **SM-3** Register baru + logout + login ulang sukses; baris `users` punya `password_hash` scrypt dan `supabase_id` NULL.
- **SM-4** Unggah gambar produk sukses, file ada di volume, `GET /api/uploads/...` 200, dan gambar bertahan setelah `docker restart`.
- **SM-5** 3 `product_images.url` menunjuk domain sendiri; `curl` ke Supabase tidak lagi dipanggil halaman produk.
- **SM-6** `npm run build` dan `npm run lint` sukses di VPS; `docker compose ps` → `Up`.
- **SM-7** Dump `jagofarm_shop` pra-migrasi ada dan bisa dipulihkan (uji `pg_restore -l`).

## 11. Arsitektur

| Komponen | Sekarang | Sesudah |
|---|---|---|
| Auth | `@supabase/ssr` + `supabase.auth.getUser()` (`src/lib/auth.ts:85-88`) | cookie `jf_session` HMAC + `users.password_hash` scrypt/bcrypt |
| Sesi | cookie `sb-*` Supabase | cookie `jf_session` (7 hari, refresh bila < 1 hari) |
| Reset password | `supabase.auth.resetPasswordForEmail` (`src/app/api/auth/forgot-password/route.ts`) | tabel `password_resets` + Resend (`src/lib/email.ts`) |
| Unggahan | `supabase.storage.from(bucket).upload` | `fs.promises.writeFile` ke `UPLOAD_DIR` + `GET /api/uploads/[...path]` |
| Gambar produk | URL `*.supabase.co` | `/api/uploads/products/<file>` |
| DB | `jagofarm_shop` (Postgres lokal) | tetap sama (+`password_resets`, `users.session_version`) |
| Env | 4 variabel Supabase + `DIRECT_URL` | `SESSION_SECRET`, `UPLOAD_DIR` |

### 11.1 Berkas yang disentuh

Baru:
- `src/lib/session.ts` — tanda tangan/verifikasi cookie, `getSessionUser`.
- `src/lib/password.ts` — `hashPassword` (scrypt), `verifyPassword` (scrypt + bcrypt legacy), `needsRehash`.
- `src/lib/rate-limit.ts` — pembatas login in-memory (IP+email).
- `src/lib/uploads.ts` — `saveUpload(file, folder)`, `resolveUploadPath`.
- `src/app/api/auth/login/route.ts`, `src/app/api/auth/logout/route.ts`.
- `src/app/api/uploads/[...path]/route.ts`.
- `prisma/migrations/<ts>_local_auth/migration.sql` (+ model `PasswordReset`, `User.sessionVersion`).
- `scripts/migrate-supabase-images.ts`, `scripts/invite-users.ts`.

Diubah:
- `src/lib/auth.ts`, `src/proxy.ts`
- `src/app/api/auth/{register,forgot-password,reset-password}/route.ts`
- `src/app/api/admin/upload/route.ts`, `src/app/api/reviews/upload/route.ts`, `src/app/api/user/avatar/route.ts`
- `src/app/(auth)/login/page.tsx`, `src/app/(auth)/register/page.tsx`, `src/app/reset-password/page.tsx`
- `src/components/layout/navbar.tsx`, `src/components/layout/mobile-nav.tsx`, `src/components/account/profile-form.tsx`, `src/components/admin/image-uploader.tsx`, `src/app/(shop)/account/page.tsx`, `src/app/(shop)/account/security/page.tsx`, `src/app/(shop)/products/[slug]/product-detail-view.tsx`
- `package.json`, `next.config.ts`, `.env.example`, `.env.example, `compose.shop.yaml` (volume), `Dockerfile.shop` (mkdir + chown)
- `.env` produksi (operasional, tidak di-commit)

Dihapus:
- `src/lib/supabase/client.ts`, `server.ts`, `middleware.ts`
- `src/app/auth/callback/route.ts`, `src/app/auth/signout/route.ts`

### 11.2 Alur login (sesudah)

```mermaid
flowchart LR
  A[Form /login] -->|POST /api/auth/login| B{rate limit}
  B -->|ok| C[users by email]
  C --> D{hash prefix}
  D -->|scrypt salt:hex| E[scrypt compare]
  D -->|bcrypt $2b$| F[bcryptjs compare]
  E --> G{cocok}
  F --> G
  G -->|ya| H[set cookie jf_session<br/>HMAC+exp 7d]
  G -->|tidak| I[401 pesan generik]
  H --> J[/account atau /admin]
  C -->|tidak ada| I
```

## 12. Review ketat

### 12.1 Tech Lead
- REQ-002 menyelamatkan 2 akun lama tanpa reset manual — bagus, tapi wajib test regresi (`tests/password.test.ts`).
- Risiko: `src/lib/auth.ts` dipakai 40+ tempat; tanda tangan fungsi dipertahankan agar perubahan terlokalisasi. **Cukup**.
- `session_version` dipakai untuk membatalkan sesi saat reset password; tanpa itu token lama tetap sah 7 hari. **Wajib, sudah masuk REQ-005**.

### 12.2 Security
- HMAC cookie tanpa library = risiko implementasi; mitigasi: `crypto.timingSafeEqual`, payload di-base64url, `exp` diperiksa sebelum query DB.
- scrypt N=131072 = ~100 MB per hash; 4 paralel = 400 MB → di VPS RAM 1,9 GB masih aman, tapi antrean wajib (NFR-002).
- Path traversal pada route file wajib diuji (E-7).
- `SESSION_SECRET` kosong → fail fast (E-8), bukan fallback.

### 12.3 UX
- User lama akan ter-logout sekali. Perlu pesan jelas di halaman login (E-1) dan email pemberitahuan sebelum rilis.
- Reset password 2 langkah (minta tautan → set password) dengan pesan generik; jangan sampai user bingung soal "email tidak datang" (E-4).

### 12.4 QA
- Test wajib: `password.test.ts` (bcrypt legacy + scrypt + rehash), `session.test.ts` (tamper cookie → 401, exp lampau → 401), `uploads.test.ts` (traversal ditolak, file tersaji), alur HTTP login/register/reset memakai Postgres dev.
- Uji manual setelah deploy: login superadmin, register, reset password, unggah gambar produk, restart container.

**Hasil review**: 0 critical, 0 high terbuka; 3 medium (hilangnya login Google, logout paksa semua user, ketergantungan filesystem tanpa S3). Readiness **8/10**.

## 13. Orkestrasi eksekusi

- Agent untuk setiap subagent: `api-9router-kilo-auto` (delegate Harness).
- Aturan: satu subagent per TASK, judul `de-supabase/<TASK-ID>`, klaim `targetFiles` lewat `claim_paths`, jalankan sendiri `doneWhen` dan tempel keluaran mentah, **tidak boleh** langkah di luar bagian "Langkah", tidak commit, tidak menyentuh `docs/specs/de-supabase/*` (milik koordinator).
- Gelombang:
  - **G-1** paralel: TASK-002 (auth core) ‖ TASK-003 (storage lokal)
  - **G-2** paralel: TASK-004 (reset/invite + migrasi user) ‖ TASK-005 (UI + proxy)
  - **G-3** koordinator: TASK-006 (build, deploy, verifikasi, notes)
- Larangan lintas gelombang: TASK-003 tidak boleh menyentuh `src/lib/auth.ts`; TASK-002 tidak boleh menyentuh route upload; TASK-005 tidak boleh mengubah logika server.
