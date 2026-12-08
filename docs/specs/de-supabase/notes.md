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
