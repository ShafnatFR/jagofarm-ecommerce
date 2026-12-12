# Catatan eksekusi de-supabase

Repo: `C:\Users\shafnats\Development\jagofarm-ecommerce` (Next.js 16.3.5, App Router).
Runner tes: `npx tsx --test` (bukan vitest).

## Status per tugas

| Tugas | Isi | Status |
|---|---|---|
| TASK-001 | backup DB + env + baseline build | Selesai |
| TASK-002 | auth core lokal (`src/lib/{password,session,rate-limit}.ts`, `/api/auth/{login,logout}`, migrasi `password_resets` + `users.session_version`) | Selesai |
| TASK-003 | storage lokal (`src/lib/uploads.ts`, `GET /api/uploads/[...path]`, 3 route upload, skrip migrasi gambar) | Selesai |
| TASK-004 | reset password + undangan (`src/lib/auth-tokens.ts`, `/api/auth/{forgot,reset}-password`, `scripts/invite-users.ts`) | Selesai |
| TASK-005 | UI + proxy lepas Supabase | Selesai |
| TASK-006 | cleanup dependency + deploy VPS | Berjalan |

## TASK-005 â€” UI lepas Supabase

Dikerjakan koordinator (subagent kilo-auto gagal 2x `upstream connection lost`, `agy` kena kuota).

Perubahan:
- `src/app/(auth)/login/page.tsx` â†’ `POST /api/auth/login`; redirect admin ke `/admin`; tombol Google dihapus.
- `src/app/(auth)/register/page.tsx` â†’ tanpa Supabase/Google.
- `src/app/reset-password/page.tsx` â†’ ditulis ulang: token dari `useSearchParams()` (dibungkus `Suspense`), status diturunkan dari URL (bukan `setState` di effect, aturan eslint `react-hooks/set-state-in-effect`), submit ke `POST /api/auth/reset-password` (410 = tautan sudah dipakai).
- `src/components/layout/navbar.tsx` + `mobile-nav.tsx` â†’ tipe `NavUser` (`name: string | null`), logout `POST /api/auth/logout`.
- `src/app/(shop)/layout.tsx` â†’ server component, `getCurrentUser()` diteruskan ke navbar.
- `src/components/account/profile-form.tsx` + `src/app/(shop)/account/security/page.tsx` â†’ `POST /api/auth/change-password` (`{currentPassword, newPassword}`).
- `src/app/(shop)/account/page.tsx` â†’ tombol logout ke `/api/auth/logout` lalu `router.replace("/")`.
- `src/app/(shop)/products/[slug]/product-detail-view.tsx` â†’ status login dari `GET /api/user/profile` (bukan Supabase realtime).
- Dihapus: `src/lib/supabase/{client,server,middleware}.ts`, `src/app/auth/{callback,signout}`.
- `scripts/create-admin.ts` ditulis ulang: bikin user + `hashPassword()` langsung (dulu butuh `SUPABASE_SERVICE_ROLE_KEY`).
- Dependency dicabut: `@supabase/ssr`, `@supabase/supabase-js`.

Jebakan yang ditemukan saat verifikasi:
1. `src/app/api/auth/login/route.ts` mengekspor `hit`/`resetRateLimitStore` â†’ `next build` gagal ("Property 'hit' is incompatible"). File route hanya boleh ekspor handler + `dynamic`; ekspor uji dihapus.
2. `.next/types` lama masih menunjuk `src/app/auth/*` yang sudah dihapus â†’ `tsc --noEmit` error. Hapus `.next/types` + `.next/dev` sebelum type-check.
3. Build pertama gagal karena unduhan Google Fonts (`next/font`) kena gangguan jaringan sesaat; ulang build sukses.

Gate akhir TASK-005 (dijalankan koordinator):
- `npx tsc --noEmit` â†’ exit 0
- `npx eslint src tests scripts` â†’ exit 0
- `npx tsx --test` â†’ 135 pass, 0 fail
- `npm run build` â†’ "Compiled successfully"
- pencarian `lib/supabase|@supabase|/auth/signout|/auth/callback` di `src` â†’ 0 hasil

## TASK-006 â€” cleanup + deploy VPS


### Hasil TASK-006 (2026-12-08)

Deploy memakai **tarball**, bukan `git pull`: `git push` ke GitHub hang (log `C:\Users\shafnats\jf-push.log` berhenti di "Connection #0 to host github.com:443 left intact"; API branch tetap `6d5a7e0`). Commit lokal tetap dibuat.

Langkah yang berhasil di VPS (`/home/ubuntu/jagofarm-shop`):
1. `tar -czf jf-shop-src.tgz --exclude=node_modules --exclude=.next --exclude=.git --exclude=.env --exclude=.env.local --exclude=public/uploads --exclude=docs .` â†’ scp â†’ extract; `rm -rf src/lib/supabase src/app/auth`.
2. `compose.shop.yaml` ditambah `volumes: - jagofarm_shop_uploads:/app/uploads` + deklarasi volume (sebelumnya tidak ada volume).
3. `.env`: 3 kunci Supabase dihapus, `DIRECT_URL` disamakan dengan `DATABASE_URL` (dulu pooler Supabase), `SESSION_SECRET` (openssl rand -hex 32) dan `UPLOAD_DIR=/app/uploads` ditambah. Backup `.env.bak-desupabase-<ts>`.
4. `npm ci` **gagal EUSAGE** (lockfile kurang `@emnapi/core@1.11.3`, `@emnapi/runtime`) â†’ pakai `npm install`, lalu lockfile hasil VPS disalin balik ke repo; `npm ci --dry-run` sekarang exit 0 (CI aman).
5. `npx prisma generate` + `npm run build` sukses.
6. Migrasi `20261206000000_local_auth` gagal dua kali:
   - P3018 FK `password_resets.user_id` bertipe `uuid` padahal `users.id` = `text` â†’ migration.sql diperbaiki (`user_id text`);
   - lalu E42601 syntax error `\ufeff` karena file ditulis ulang dengan BOM â†’ ditulis UTF-8 tanpa BOM.
   Karena `docker compose run` memakai isi image (bukan host), migrasi dijalankan dengan bind mount: `docker compose run --rm --no-deps -v /home/ubuntu/jagofarm-shop/prisma:/app/prisma shop npx prisma migrate deploy`, setelah `prisma migrate resolve --rolled-back 20261206000000_local_auth`.
7. Image dibangun ulang + `up -d`.

Verifikasi produksi:
- DB: kolom `users.session_version` ada, tabel `password_resets` ada (0 baris).
- Volume upload ter-mount: `/app/uploads` di container.
- `https://e-commerce.jagofarm.dev/` 200, `/products` 200, `/login` 200, `/account` 307 (belum login).
- Login lokal: `POST /api/auth/login` `{"email":"superadmin@jagofarm.id"}` â†’ **200**, set cookie `jf_session`, `GET /admin` 200, `GET /account` 200.
- Password superadmin di-set lokal (scrypt `salt:key` di `users.password_hash`) karena hash lama hanya ada di Supabase Auth; nilainya tetap di `C:\Users\shafnats\Documents\Key\jagofarm-env\shop-superadmin.txt`.

Catatan/terbuka:
- 7 user tanpa `password_hash` belum bisa login â†’ jalankan `npx tsx scripts/invite-users.ts` (tulis `invite-links.txt`) + kirim tautan undangan.
- 3 gambar produk lama masih URL `*.supabase.co` (REQ-008 `scripts/migrate-supabase-images.ts` belum dijalankan); upload baru sudah lokal.
- Reset password butuh `RESEND_API_KEY` aktif; mailer gagal hanya di-log.
- `git push` ke GitHub masih gagal dari mesin ini; repo remote tertinggal di `6d5a7e0`.

## Google OAuth (login/daftar dengan Google) — 2026-12-08

Kode selesai, terdeploy, tetapi **belum bisa dipakai**: Google membalas `Error 401: deleted_client` ("The OAuth client was deleted") untuk `GOOGLE_CLIENT_ID` yang ada di `.env`. Client OAuth lama sudah dihapus, jadi harus dibuat ulang di Google Cloud Console.

Yang ditambahkan:
- `src/lib/google-oauth.ts` — `googleConfig()`, `createState()`, `isStateValid()` (konstan waktu), `callbackUrl()`, `buildAuthUrl()`, `exchangeCode()` (token + userinfo), `profileFromUserinfo()` (menolak `email_verified !== true`), `sanitizeNext()` (hanya path internal).
- `src/app/api/auth/google/route.ts` — GET, set cookie `jf_oauth_state` = `state|next` (10 menit), redirect ke accounts.google.com.
- `src/app/api/auth/google/callback/route.ts` — verifikasi state, tukar code, login-atau-daftar per email (buat `cart` bila user baru), set cookie `jf_session`, redirect `/admin` (role admin) atau `/account`.
- Tombol "Masuk dengan Google" di `/login` dan "Daftar dengan Google" di `/register`; `/login?error=google_*` dipetakan ke pesan Indonesia.
- `tests/google-oauth.test.ts` (5 test).
- Gate: `npx tsc --noEmit` 0, `npx eslint src tests scripts` 0, `npx tsx --test` 140 pass 0 fail, `npm run build` sukses.

Verifikasi live: `GET /api/auth/google` → 307 ke accounts.google.com dengan `redirect_uri=https://e-commerce.jagofarm.dev/api/auth/google/callback` + cookie `jf_oauth_state`; callback dengan `?error=access_denied` → `/login?error=google_dibatalkan`; callback tanpa cookie → `/login?error=google_state_tidak_valid`.

Yang harus dilakukan manual (Google Cloud Console):
1. Buat OAuth client ID tipe *Web application*.
2. Authorized redirect URI: `https://e-commerce.jagofarm.dev/api/auth/google/callback` (tambahan opsional: `http://localhost:3000/api/auth/google/callback`).
3. Isi `GOOGLE_CLIENT_ID` + `GOOGLE_CLIENT_SECRET` di `.env` VPS, lalu `docker compose -f compose.shop.yaml up -d --force-recreate` (env_file dibaca saat container dibuat; restart saja tidak cukup).
## Google OAuth aktif (2026-12-09)

Client OAuth lama (`124590988647-...`) sudah dihapus di Google (`deleted_client`). Diganti client baru dari Google Cloud Console:
- `GOOGLE_CLIENT_ID` = `193854199234-0d61t98ha2ur06eqto01u3ovgmc75ck9.apps.googleusercontent.com` (project 193854199234).
- Disimpan di VPS `/home/ubuntu/jagofarm-shop/.env` (backup `.env.bak-gclient-<ts>`) dan di `.env` lokal; nilai secret hanya ada di `.env` masing-masing + file JSON asli di `C:\Users\shafnats\Documents\Key\GoogleKey\JagoFarm\`.
- Authorized redirect URI terdaftar: `https://e-commerce.jagofarm.dev/api/auth/google/callback` dan `http://localhost:3000/api/auth/google/callback`; JS origin `https://e-commerce.jagofarm.dev`, `http://localhost:3000`.
- Container di-recreate (`docker compose -f compose.shop.yaml up -d --force-recreate`) karena `env_file` dibaca saat container dibuat.

Bukti: `GET https://e-commerce.jagofarm.dev/api/auth/google` → 307 ke `accounts.google.com/o/oauth2/v2/auth` dengan client_id baru; Google membalas 302 ke `/v3/signin/identifier` (bukan `/signin/oauth/error`), artinya client hidup. Sisa uji manual: login satu akun Google sampai dapat cookie `jf_session` dan mendarat di `/account`.

## Pembersihan data produksi (2026-12-13)

Tujuan: buang data dummy, sisakan katalog resmi.

Skema TIDAK bisa dibangun dari `prisma/migrations` (hanya 13 migrasi; migrasi pertama `20261007220000_shipping_marketplace_standard` meng-`ALTER` tabel `products` yang tidak pernah dibuat). `prisma migrate reset` karena itu menghapus schema lalu gagal (`42P01 relation "products" does not exist`) dan membuat situs down. **Jangan ulangi**: skema harus dipulihkan dari dump.

Prosedur yang dipakai:
1. Pulihkan skema: `docker exec -i jagofarm-prod-database-1 pg_restore -U pilot -d jagofarm_shop --no-owner --no-acl < /home/ubuntu/backup-shop-dummy-202612130216.dump` (30 tabel).
2. Kosongkan data tanpa menyentuh `_prisma_migrations`: DO block yang meng-`truncate table public.%I cascade` untuk semua `pg_tables` schema public kecuali `_prisma_migrations`.
3. Seed katalog resmi: `docker compose -f compose.shop.yaml run --rm --no-deps shop npx tsx prisma/seed.ts` → 32 kategori, 35 produk, 32 varian, 78 gambar.
4. Kosongkan volume upload lama: `docker run --rm -v jagofarm-shop_jagofarm_shop_uploads:/u alpine sh -c 'rm -rf /u/*'`.
5. Insert superadmin dengan hash scrypt (`node -e` + `crypto.scryptSync`, N=131072 R=8 P=1 keylen 64, format `saltHex:keyHex`).

Hasil: `users=3` (`admin@jagofarm.id` bcrypt `admin123`, `customer@test.com` bcrypt `customer123`, `superadmin@jagofarm.id` scrypt), `products=35`, `categories=32`, `product_variants=32`, `product_images=78` (semua `/placeholder-product.png`, tidak ada lagi URL Supabase), `orders=0`, `carts=1`. Live `/` 200, `/products` 200, `/login` 200; `POST /api/auth/login` superadmin → 200 + cookie `jf_session`.