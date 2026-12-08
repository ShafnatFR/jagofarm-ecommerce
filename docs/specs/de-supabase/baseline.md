# Baseline sebelum de-supabase (TASK-001)

Diambil: 2026-12-08 15:20 (WIB) dari VPS2 43.134.225.201.

## Backup
| Item | Lokasi | Ukuran |
|---|---|---|
| Dump `jagofarm_shop` (custom format, -Z6) | VPS `/home/ubuntu/backup-shop-pra-desupabase-202612081520.dump` + lokal `C:\backup\shop-pra-desupabase\` | 77.267 byte |
| TOC (`pg_restore -l`) | — | 184 baris (≥ 20 syarat minimum) |
| Env produksi | VPS `/home/ubuntu/backup-env-shop-pra-desupabase.env` (600) + lokal `C:\backup\shop-pra-desupabase\` | 2.641 byte |
| Repo VPS | `/home/ubuntu/jagofarm-shop` @ `6d5a7e0` | — |
| Repo lokal | `C:\Users\shafnats\Development\jagofarm-ecommerce` @ `6d5a7e0`, working tree bersih | — |

## Data
```
users=9  orders=0  products=2  product_images=3  reviews=0
```
Catatan: `orders` kosong dan `reviews` kosong → uji alur ulasan/checkout di produksi tidak bisa mengandalkan data lama; gunakan akun uji.

## Container
```
jagofarm-shop            Up 13 hours
rag-anythingllm          Up 4 days (healthy)
jagofarm-prod-web-1      Up 10 days
jagofarm-prod-api-1      Up 2 weeks (healthy)
jagofarm-prod-mailbox-1  Up 6 weeks (healthy)
jagofarm-prod-database-1 Up 8 weeks (healthy)
```

## Toolchain host
```
node v22.23.4
npm 10.9.9
```
Runner test repo: `tsx --test` (`npm test`), **bukan** vitest.

## Build pembanding
`npm run build` versi `6d5a7e0` dijalankan di VPS, log `/home/ubuntu/baseline-build.log`.
Hasil: lihat baris `exit=` di akhir log (0 = sukses). Ini pembanding untuk TASK-006.

## Rollback (bila TASK-006 gagal)
1. `cd /home/ubuntu/jagofarm-shop && git checkout 6d5a7e0`
2. `cp /home/ubuntu/backup-env-shop-pra-desupabase.env .env && chmod 600 .env`
3. `docker compose -f compose.shop.yaml build && docker compose -f compose.shop.yaml up -d`
4. Bila skema berubah: `docker exec -i jagofarm-prod-database-1 pg_restore -U pilot -d jagofarm_shop --clean --no-owner --no-acl < /home/ubuntu/backup-shop-pra-desupabase-202612081520.dump`
