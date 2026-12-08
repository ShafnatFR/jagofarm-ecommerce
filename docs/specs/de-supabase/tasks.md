# Tasks — de-supabase

Rujukan requirement: `prd.md` REQ-001..REQ-010. Gate kualitas: **strict** (`npm run build`, `npm run lint`, test baru, uji manual di VPS).

## Ringkasan fase

| Fase | TASK | Sifat | Prasyarat |
|---|---|---|---|
| PH-0 | TASK-001 Backup & baseline | sekuensial | — |
| PH-1 | TASK-002 Auth core | paralel (G-1) | TASK-001 |
| PH-1 | TASK-003 Storage lokal | paralel (G-1) | TASK-001 |
| PH-2 | TASK-004 Reset password + migrasi 9 user | paralel (G-2) | TASK-002 |
| PH-2 | TASK-005 UI + proxy | paralel (G-2) | TASK-002 |
| PH-3 | TASK-006 Build, deploy, verifikasi | sekuensial | TASK-003, TASK-004, TASK-005 |

---

## TASK-001 — Backup & baseline
**Tujuan**: titik pulih sebelum apa pun berubah.
**targetFiles**: tidak ada file repo (operasional).
**Langkah**:
1. `docker exec jagofarm-prod-database-1 pg_dump -U pilot -d jagofarm_shop -Fc -Z6 > /home/ubuntu/backup-shop-pra-desupabase-$(date +%Y%m%d%H%M).dump` lalu `pg_restore -l` untuk bukti TOC > 0.
2. Salin `.env` produksi ke `/home/ubuntu/backup-env-shop-pra-desupabase.env` (chmod 600), simpan salinan lokal `C:\backup\`.
3. Catat baseline: `docker compose -f compose.shop.yaml ps`, jumlah baris `users`, `orders`, `product_images`.
4. Rekam `npm run build` versi sekarang (harus sukses) sebagai pembanding.

**doneWhen**: dump ada, `pg_restore -l` mengeluarkan ≥ 20 baris TOC, `.env` tersalin, baseline tertulis di `docs/specs/de-supabase/baseline.md`.
**Catatan**: tanpa langkah ini, TASK-006 dilarang jalan.

---

## TASK-002 — Auth core (sesi cookie + password lokal)
**Requirement**: REQ-001, REQ-002, REQ-003, REQ-004, REQ-006, NFR-001, NFR-002.
**targetFiles**: `src/lib/session.ts`, `src/lib/password.ts`, `src/lib/rate-limit.ts`, `src/lib/auth.ts`, `src/app/api/auth/login/route.ts`, `src/app/api/auth/logout/route.ts`, `src/app/api/auth/register/route.ts`, `prisma/schema.prisma`, `prisma/migrations/*_local_auth/migration.sql`, `tests/password.test.ts`, `tests/session.test.ts`.
**Langkah**:
1. `prisma/schema.prisma`: model `PasswordReset { id String @id @default(cuid()), userId String, tokenHash String @unique, expiresAt DateTime, usedAt DateTime?, createdAt DateTime @default(now()) } @@map("password_resets")`; `User.sessionVersion Int @default(0) @map("session_version")`. Migrasi SQL manual (`prisma migrate diff` boleh) — jangan `migrate dev`.
2. `src/lib/password.ts`: `hashPassword` (scrypt N=131072, r=8, p=1, maxmem 256 MB, salt 32 byte hex → `salt:hex`), `verifyPassword` (deteksi `$2a$/$2b$` → `bcryptjs.compare`, selain itu scrypt + `timingSafeEqual`), `needsRehash`.
3. `src/lib/session.ts`: `createSessionValue(userId, version)`, `readSessionValue(cookie)` → `{userId, version} | null`, HMAC-SHA256 dengan `SESSION_SECRET` (throw saat modul dimuat bila kosong), format `base64url(payload).base64url(sig)`, payload `{u,v,e}`.
4. `src/lib/rate-limit.ts`: map in-memory `key → {count, resetAt}`, 5/15 menit, `429` bila lewat.
5. `src/lib/auth.ts`: `getCurrentUser()` baca cookie → verifikasi → `prisma.user.findUnique` → cocokkan `sessionVersion`; fungsi `require*` **tidak berubah tanda tangan**.
6. Route `POST /api/auth/login` (rate limit → cari user → verify → rehash bila `needsRehash` → set cookie), `POST /api/auth/logout` (cookie `Max-Age=0`), tulis ulang `POST /api/auth/register` (tanpa Supabase, set cookie, `role: "customer"`).
7. Test: bcrypt legacy cocok, scrypt cocok/tidak cocok, rehash terdeteksi, cookie diubah byte → `null`, `exp` lampau → `null`, `SESSION_SECRET` kosong → throw.

**doneWhen**: `npx tsc --noEmit` exit 0; `npx tsx --test tests/password.test.ts tests/session.test.ts` lulus; `curl -i -X POST localhost:3000/api/auth/login -d '{"email":"superadmin@jagofarm.id","password":"<dari file kredensial>"}'` → `200` + `Set-Cookie: jf_session=`; password salah → `401`; 6 percobaan → `429`.
**Larangan**: jangan sentuh route upload, `src/app/(auth)/**`, `src/proxy.ts`, `package.json` (hapus dependensi = TASK-006).

---

## TASK-003 — Storage lokal
**Requirement**: REQ-007, REQ-008, NFR-005, E-5..E-7, E-14.
**targetFiles**: `src/lib/uploads.ts`, `src/app/api/uploads/[...path]/route.ts`, `src/app/api/admin/upload/route.ts`, `src/app/api/reviews/upload/route.ts`, `src/app/api/user/avatar/route.ts`, `scripts/migrate-supabase-images.ts`, `compose.shop.yaml`, `Dockerfile.shop`, `next.config.ts`, `tests/uploads.test.ts`.
**Langkah**:
1. `src/lib/uploads.ts`: `saveUpload(file, folder)` (validasi 5 MB + MIME/ext, tulis `UPLOAD_DIR/<folder>/<ts>-<uuid>.<ext>` via `.tmp` + rename), `resolveUploadPath(rel)` (tolak `..`, wajib prefix `UPLOAD_DIR`), `deleteUpload(rel)`.
2. Route `GET /api/uploads/[...path]` → `fs.readFile`, content-type dari ekstensi, `Cache-Control: immutable`, `400` untuk traversal, `404` bila tidak ada.
3. Ganti tiga route unggah memakai `saveUpload`; respons tetap `{ url }` dengan `url = /api/uploads/...`; avatar lama dihapus setelah sukses.
4. **VPS (bukan repo)**: `compose.shop.yaml` + `Dockerfile.shop` hanya ada di `/home/ubuntu/jagofarm-shop/`, diubah koordinator pada TASK-006 — volume `jagofarm_shop_uploads:/app/uploads` + env `UPLOAD_DIR=/app/uploads`, `RUN mkdir -p /app/uploads && chown -R node:node /app/uploads`. Subagent TASK-003 hanya menyiapkan kode yang membaca `UPLOAD_DIR` (default `/app/uploads`, fallback `./public/uploads` saat dev lokal).
5. `next.config.ts`: `images.remotePatterns` Supabase dihapus bila tidak ada URL Supabase lain; bila masih perlu, biarkan dengan komentar `// ponytail: hapus setelah TASK-006`.
6. `scripts/migrate-supabase-images.ts`: unduh 3 file dari bucket publik → `uploads/products/`, verifikasi ukuran byte sama, `UPDATE product_images SET url=$1 WHERE id=$2` (idempoten: lewati bila URL sudah `/api/uploads/`).
7. Test `tests/uploads.test.ts`: traversal `../../etc/passwd` → `400`; file sah → `200` + content-type benar; > 5 MB → `400`.

**doneWhen**: `npx tsc --noEmit` exit 0; `npx tsx --test tests/uploads.test.ts` lulus; `npx tsx scripts/migrate-supabase-images.ts` → `3 file dipindahkan` (dijalankan di VPS saat TASK-006 bila lokal tanpa DB); SQL `select url from product_images` semuanya `/api/uploads/...`; `GET /api/uploads/products/<file>` → `200` + ukuran byte sama dengan aslinya.
**Larangan**: jangan sentuh `src/lib/auth.ts`, `src/lib/session.ts`, `src/lib/password.ts`, `prisma/schema.prisma`.

---

## TASK-004 — Reset password + migrasi 9 user
**Requirement**: REQ-005, REQ-009, E-2, E-3, E-4, E-9.
**DependsOn**: TASK-002.
**targetFiles**: `src/app/api/auth/forgot-password/route.ts`, `src/app/api/auth/reset-password/route.ts`, `src/lib/mailer-auth.ts`, `src/lib/auth-tokens.ts`, `scripts/invite-users.ts`, `tests/password-reset.test.ts`.
**Langkah**:
1. `src/lib/auth-tokens.ts`: `issueToken(userId, ttlMinutes)` → token acak 32 byte (hex), simpan `sha256(token)` di `password_resets`, kembalikan token; `consumeToken(token)` → validasi belum `usedAt`, belum `expiresAt`, tandai `usedAt`, naikkan `users.session_version`.
2. `src/lib/mailer-auth.ts`: kirim email "Atur password" memakai `src/lib/email.ts`; gagal kirim → log + tetap sukses.
3. Tulis ulang `forgot-password` (selalu pesan generik, token 60 menit) dan `reset-password` (`{token, password}` min 8, `410` bila token dipakai, `400` bila kedaluwarsa/tidak ada; setelah sukses → hapus cookie sesi user tersebut).
4. `scripts/invite-users.ts`: pilih `users` dengan `password_hash IS NULL`, terbitkan token 7 hari, kirim email, tulis `docs/specs/de-supabase/invite-links.txt` (email + URL, **tanpa** password).
5. Test: token sah → password berubah & token hangus; token dipakai 2× → `410`; token kedaluwarsa → `400`; forgot untuk email tak terdaftar → pesan generik `200` dan tidak membuat baris.

**doneWhen**: `npx tsc --noEmit` exit 0; `npx tsx --test tests/password-reset.test.ts` lulus; `npx tsx scripts/invite-users.ts` → `7 tautan dibuat`; `select count(*) from password_resets` bertambah 7; `invite-links.txt` ada dan tidak memuat string password.
**Larangan**: jangan sentuh UI, `src/lib/auth.ts`, route upload.

---

## TASK-005 — UI & proxy tanpa Supabase
**Requirement**: REQ-006 (bagian klien), E-1, E-10, NFR-007.
**DependsOn**: TASK-002.
**targetFiles**: `src/proxy.ts`, `src/app/(auth)/login/page.tsx`, `src/app/(auth)/register/page.tsx`, `src/app/reset-password/page.tsx`, `src/components/layout/navbar.tsx`, `src/components/layout/mobile-nav.tsx`, `src/components/account/profile-form.tsx`, `src/components/admin/image-uploader.tsx`, `src/app/(shop)/account/page.tsx`, `src/app/(shop)/account/security/page.tsx`, `src/app/(shop)/products/[slug]/product-detail-view.tsx`.
**Langkah**:
1. `src/proxy.ts`: ganti `updateSession` Supabase dengan pemeriksaan cookie `jf_session` (verifikasi ringan, refresh bila < 1 hari).
2. Halaman login: form `POST /api/auth/login`, hapus tombol Google + `createClient`, tampilkan pesan E-1 bila cookie `sb-` masih ada.
3. Halaman register: `POST /api/auth/register` + field `referralCode` tetap; hapus alur konfirmasi email Supabase.
4. Halaman reset password: dua mode (`?token=` → form password baru; tanpa token → minta tautan).
5. `navbar.tsx`, `mobile-nav.tsx`: status login dari props server (bukan `supabase.auth.getUser()` di klien).
6. `profile-form.tsx`, `account/page.tsx`, `account/security/page.tsx`, `product-detail-view.tsx`: hapus `createClient`, pakai data props/`fetch` ke API yang ada.
7. `image-uploader.tsx`: tetap memakai `{ url }` dari route upload (tidak perlu perubahan logika; hanya hapus import supabase bila ada).

**doneWhen**: `grep -rn "@/lib/supabase\|@supabase/" src` → 0 hasil; `npm run lint` exit 0; `npm run build` exit 0; login manual di browser dev berhasil dan `/admin` terbuka untuk superadmin; login/register/reset menampilkan error validasi tanpa reload penuh.
**Larangan**: jangan mengubah logika server/route API; jangan sentuh `prisma/schema.prisma`.

---

## TASK-006 — Bersihkan dependensi, deploy, verifikasi (koordinator)
**Requirement**: REQ-010, SM-1..SM-7, NFR-004, NFR-006.
**DependsOn**: TASK-003, TASK-004, TASK-005.
**Langkah**:
1. `npm uninstall @supabase/ssr @supabase/supabase-js`; hapus `src/lib/supabase/*`, `src/app/auth/callback`, `src/app/auth/signout`; `grep -ri supabase src prisma/migrations --include=*.ts --include=*.tsx` → 0 (migrasi lama dikecualikan).
2. `.env` produksi: hapus 4 kunci Supabase + `DIRECT_URL`; tambah `SESSION_SECRET` (`openssl rand -hex 32`) + `UPLOAD_DIR=/app/uploads`. Perbarui `.env.example` dan `.env.example (placeholder).
3. Backup ulang DB, lalu `prisma migrate deploy`.
4. Deploy: `git pull` di VPS, `docker compose build`, `up -d`, cek `docker compose ps` → `Up`, volume terpasang.
5. Verifikasi SM-2..SM-6 dengan curl + browser: login superadmin, register baru, logout, reset password (token dari `invite-links.txt`), unggah gambar, `docker restart jagofarm-shop` lalu pastikan gambar masih tersaji.
6. Tulis `docs/specs/de-supabase/notes.md` (hasil, jebakan, perintah rollback) dan `deploy-notes`.

**doneWhen**: semua gate hijau, `docs/specs/de-supabase/notes.md` ada, `docker compose ps` `Up`, SM-1..SM-7 terpenuhi dengan bukti tempelan.

---

## Peta requirement → task

| Requirement | TASK |
|---|---|
| REQ-001 login | 002 |
| REQ-002 dua format hash | 002 |
| REQ-003 register | 002 |
| REQ-004 logout | 002 |
| REQ-005 reset password | 004 |
| REQ-006 sesi menggantikan Supabase | 002, 005 |
| REQ-007 storage lokal | 003 |
| REQ-008 migrasi gambar | 003 |
| REQ-009 9 user lama | 004 |
| REQ-010 lepas dependensi | 006 |

## Peta file → task

| File | TASK |
|---|---|
| `src/lib/{session,password,rate-limit,auth}.ts` | 002 |
| `src/app/api/auth/{login,logout,register}/route.ts` | 002 |
| `src/lib/uploads.ts`, `src/app/api/uploads/[...path]/route.ts` | 003 |
| `src/app/api/{admin/upload,reviews/upload,user/avatar}/route.ts` | 003 |
| `src/app/api/auth/{forgot-password,reset-password}/route.ts`, `scripts/invite-users.ts` | 004 |
| `src/proxy.ts`, `src/app/(auth)/**`, `src/app/reset-password/page.tsx`, komponen | 005 |
| `package.json`, `.env*`, `compose.shop.yaml`, `Dockerfile.shop` | 006 |
