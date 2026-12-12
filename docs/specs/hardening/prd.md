# PRD — Hardening e-commerce (baseline migrasi, backup, role DB terbatas)

Status: **selesai** (lihat `notes.md` untuk bukti). Lingkup: repo `jagofarm-ecommerce` + VPS2 `/home/ubuntu/jagofarm-shop`.

## 1. Masalah

| # | Masalah | Dampak |
|---|---|---|
| 1 | `prisma/migrations` (13 migrasi) tidak bisa membangun skema dari nol — migrasi pertama meng-`ALTER products` yang tak pernah dibuat | `migrate deploy`/`reset` di DB baru gagal `42P01`; satu-satunya cara pulih adalah dump manual |
| 2 | Cron backup menunjuk skrip yang tidak ada (`backup-shop-db.sh`, `cron-shop-jobs.sh` hilang) | Tidak ada backup terjadwal; dump terakhir 2026-12-08 |
| 3 | Aplikasi memakai superuser `pilot` | Bug/injeksi bisa membaca & menulis DB `jagofarm` (IoT) di instance yang sama |
| 4 | Role sisa `jagofarm_ecom` | Jejak proyek mati, membingungkan audit |

## 2. Requirement

- **REQ-001 Baseline migrasi.** `prisma/migrations` hanya berisi `00000000000000_baseline` yang merepresentasikan skema penuh; `prisma migrate deploy` di DB kosong menghasilkan 30 tabel dan `migrate diff` = kosong (no drift).
- **REQ-002 Rekonsiliasi produksi.** `_prisma_migrations` produksi diisi ulang dengan baseline `--applied`, drift produksi diperbaiki sampai `migrate status` = up to date dan `migrate diff` = kosong.
- **REQ-003 Backup terjadwal.** Skrip backup nyata ada di host, dijalankan cron harian 03:00, menghasilkan dump `-Fc` yang lolos `pg_restore -l`, rotasi 7 file.
- **REQ-004 Drill restore.** Dump produksi harus terbukti bisa direstore ke database lain dan jumlah barisnya sama dengan produksi.
- **REQ-005 Least privilege.** Aplikasi memakai role `shop_app` (LOGIN, tanpa SUPERUSER/CREATEDB/CREATEROLE) dengan hak DML pada skema `public` DB `jagofarm_shop` saja; tidak bisa CONNECT ke DB `jagofarm` dan tidak bisa DDL.
- **REQ-006 Bersih-bersih.** Role `jagofarm_ecom` di-drop; database scratch (`jagofarm_scratch`, `jagofarm_drill`) tidak ditinggal.

## 3. Non-goals

Tidak mengubah skema domain, tidak mengubah kode aplikasi, tidak menyentuh DB `jagofarm` (IoT), tidak memasang pgBackRest/WAL archiving (cukup dump harian; tambahkan bila perlu PITR).

## 4. NFR

- NFR-001 Password role dibuat acak di server, disimpan 600, tidak masuk git.
- NFR-002 Rollback tiap perubahan: `.env.bak-shopapp-*`, `dump` sebelum rekonsiliasi, migrasi lama tetap di riwayat git.
- NFR-003 Backup harian ≤ beberapa detik untuk ukuran sekarang (80 KB dump, 2 s).

## 5. Edge case

| Kode | Kasus | Penanganan |
|---|---|---|
| E-1 | `password_resets` prod bertipe `timestamptz(6)` vs datamodel `TIMESTAMP(3)` | ALTER tipe + recreate FK |
| E-2 | `_prisma_migrations` berisi migrasi gagal & duplikat | `delete from _prisma_migrations` lalu `migrate resolve --applied 00000000000000_baseline` |
| E-3 | `docker compose run -e DATABASE_URL=` tidak menimpa `env_file` | uji isolasi pakai cluster lokal 5433, bukan `-e` |
| E-4 | `docker exec` tanpa `-i` membuat psql membaca EOF → skrip SQL "sukses" tapi tidak jalan | selalu `docker exec -i` |
| E-5 | Cron menunjuk skrip hilang | buat ulang skripnya, bukan menghapus cron |
