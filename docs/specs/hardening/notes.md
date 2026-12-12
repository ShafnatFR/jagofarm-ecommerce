# Hardening — hasil eksekusi (2026-12-13)

Semua bukti di bawah dijalankan langsung pada VPS2 (`vps2`, `/home/ubuntu/jagofarm-shop`, container `jagofarm-prod-database-1`, DB `jagofarm_shop`, user superuser `pilot`).

## REQ-001 Baseline migrasi — SELESAI

- `prisma/migrations/00000000000000_baseline/migration.sql` dibuat dari `npx prisma migrate diff --from-empty --to-schema-datamodel prisma/schema.prisma --script`: 24.466 byte, 708 baris, LF, tanpa BOM, 29 tabel + 4 enum + 45 index + 33 FK.
- 13 migrasi lama dihapus (ada di riwayat git, tidak bisa rebuild skema).
- Uji rebuild di DB kosong (cluster lokal 5433, DB `jagofarm_baseline_test`): `prisma migrate deploy` → applied; `pg_tables` = **30**; `migrate diff --from-url … --to-schema-datamodel …` = **kosong**.
- Commit `2c77c9e`.

Jebakan: `npx prisma migrate diff … | Set-Content -NoNewline` **menghapus semua newline**; Prisma tetap melaporkan "applied" padahal hanya statement pertama jalan. Tulis dengan `[IO.File]::WriteAllText` + `UTF8Encoding($false)` dan verifikasi jumlah baris > 100.

## REQ-002 Rekonsiliasi produksi — SELESAI

1. `delete from _prisma_migrations` (DELETE 19: 13 applied + 2 gagal + duplikat).
2. `docker compose run --rm --no-deps -v /home/ubuntu/jagofarm-shop/prisma:/app/prisma shop npx prisma migrate resolve --applied 00000000000000_baseline` → `prisma migrate status` = "1 migration found … Database schema is up to date!".
3. Drift tersisa: `password_resets.expires_at/used_at/created_at` = `timestamptz(6)` (datamodel `TIMESTAMP(3)`) dan FK perlu dibuat ulang → `alter table … alter column … type timestamp(3)` ×3, drop + add `password_resets_user_id_fkey` (on delete cascade on update cascade).
4. `migrate diff` ulang → "-- This is an empty migration." = **tanpa drift**.
5. Data utuh: tables=30, users=4, products=5, orders=0.

## REQ-003 Backup terjadwal — SELESAI (sebelumnya RUSAK)

- Temuan: crontab berisi `0 3 * * * /home/ubuntu/backup-shop-db.sh` dan `5 3 * * * /home/ubuntu/cron-shop-jobs.sh`, tetapi **kedua skrip tidak ada** → tidak ada backup sejak 2026-12-08.
- `/home/ubuntu/backup-shop-db.sh` ditulis ulang: `pg_dump -Fc -Z6` dari container → `/home/ubuntu/backups/shop-YYYYmmdd-HHMM.dump`, verifikasi `pg_restore -l`, rotasi 7 file, log `/home/ubuntu/backup-shop-db.log`, `chmod +x`.
- Uji manual: `shop-20261213-0333.dump` 80.831 byte, log `OK … toc-readable`.
- Baris cron `cron-shop-jobs.sh` dihapus (skripnya hilang tanpa sumber; tidak bisa dipulihkan).

## REQ-004 Drill restore — SELESAI

| Langkah | Hasil |
|---|---|
| `pg_dump` prod | 2 s, 80.831 byte |
| `create database jagofarm_drill` + `pg_restore --no-owner --no-acl` | 2 s, exit 0, **0 warning** |
| Isi hasil restore | tables=30, users=4, products=5, images=5 (sama dengan produksi) |
| Produksi setelah drill | users=4, products=5 (tidak berubah) |
| `jagofarm_drill` | di-drop |

## REQ-005 Role terbatas `shop_app` — SELESAI

- Role `shop_app` (LOGIN, NOSUPERUSER, NOCREATEDB, NOCREATEROLE, NOREPLICATION), password acak 32 hex di `/home/ubuntu/.shopapp-password` (600).
- Grant: `connect` DB `jagofarm_shop`; `usage` schema `public`; SELECT/INSERT/UPDATE/DELETE semua tabel + `alter default privileges` (tabel baru ikut); usage+select semua sequence.
- Revoke: `all on database jagofarm from shop_app`, `connect on database jagofarm from public`.
- Bukti: login `shop_app` → `jagofarm_shop users=4` OK; ke DB `jagofarm` → `FATAL: User does not have CONNECT privilege`; `create table zzz_probe` → syntax/permission error (tidak bisa DDL).
- `.env` produksi: `DATABASE_URL` dan `DIRECT_URL` → `postgresql://shop_app:…@database:5432/jagofarm_shop` (backup `.env.bak-shopapp-202612130333`), `chmod 600`, container `up -d --force-recreate`.
- A/B test: login `customer@test.com` = 200 baik dengan URL `pilot` maupun `shop_app`; situs `/` = 200, `/products` = 200, `/api/products` = 200.

Jebakan: `docker exec` **tanpa `-i`** membuat psql membaca EOF → blok `create role`/`grant` "sukses" (exit 0) tanpa satu statement pun jalan. Selalu `docker exec -i` untuk heredoc SQL.

## REQ-006 Bersih-bersih — SELESAI

- `drop role jagofarm_ecom` (role sisa proyek Rust).
- DB scratch `jagofarm_scratch`, `jagofarm_drill` di-drop; dump drill & file bantu di `/home/ubuntu` dibersihkan (sisa `drill-summary.txt`).

## Sisa / terbuka

1. Backup harian baru berjalan sekali secara manual — konfirmasi besok bahwa `shop-20261214-0300.dump` muncul otomatis.
2. `pilot` tetap superuser dan dipakai proses lain (IoT `jagofarm`); password `pilot` ada di `.env` lama `pilot`? sudah tidak dipakai shop.
3. Belum ada WAL archiving / PITR (hanya dump harian, RPO ≤ 24 jam).
4. `RESEND_API_KEY` masih tidak valid → email reset/undangan tidak terkirim.
5. 2 user tanpa `password_hash` (`shafnatfuainiramadhan@gmail.com`, akun uji) perlu undangan.
