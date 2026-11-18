# PRD — JagoFarm E-Commerce

**Versi:** 1.0  
**Bahasa:** Indonesia  
**Status:** Draft — dihasilkan dari analisis base codingan nyata dan DB Supabase (bukan asumsi)  
**Project:** JagoFarm E-Commerce  
**Path:** `C:/Users/shafnats/Development/jagofarm-ecommerce`  
**Repo:** `github.com/ShafnatFR/jagofarm-ecommerce` (branch `main`)  
**Hosting:** Vercel (`jagofarm-ecommerce.vercel.app`)  
**Database:** Supabase PostgreSQL (project `olwexymkevbllhyutnfj`, region `ap-southeast-1`)

---

## 1. Latar Belakang

JagoFarm adalah platform e-commerce pertanian / petani milik dalam yang menjual produk pertanian (dan varian produk) secara online. Platform ini dibangun dengan stack modern dan sudah memiliki sejumlah fitur inti yang aktif di produksi:

- Next.js 16.3.5 (App Router), React 19, Tailwind CSS v4, Radix UI, Zustand, Framer Motion, TypeScript
- Prisma 5 + PostgreSQL/Supabase
- Pembayaran dual provider: Midtrans Snap + Mayar (via provider registry)
- Loyalty poin + referral, konsultasi/tiket (guest + access token), blog CMS, retur/refund workflow, opname stok, low-stock alert, shipping quote, notifikasi WhatsApp, PDF invoice, admin notification bell, 2FA admin TOTP, content pages editable admin, Q&A produk, wishlist, cart lingering reminder

PRD ini merumuskan kebutuhan produk secara lengkap sebagai acuan tim pengembangan, QA, dan stakeholder. Dokumen ini dirancang agar konsisten dengan kode yang sudah ada di repository dan skema Prisma aktual (`prisma/schema.prisma`).

## 2. Tujuan

| No | Tujuan | Keterangan |
|----|--------|------------|
| 1 | Menyediakan tokoh online untuk penjualan produk pertanian dengan varian multi-dimensi | Maksimal 3 grup opsi per produk (standar Shopify) |
| 2 | Meningkatkan loyalitas pelanggan melalui poin dan referral | Saldo poin, kode referral unik, reward points |
| 3 | Mengelola konsultasi pelanggan (termasuk guest) tanpa harus login | Access token untuk tamu |
| 4 | Mengelola retur dan refund yang terstruktur | Workflow request → approve/reject → refunded |
| 5 | Mengelola stok secara akurat dengan opname | Stok sistem vs stok fisik, selisih tercatat |
| 6 | Menyediakan konten edukasi dan SEO melalui blog CMS | Artikel terbit, slug, SEO title/desc |
| 7 | Memastikan keamanan admin dengan 2FA TOTP | `totpSecret` + `totpEnabled` |
| 8 | Mendukung pembayaran multi-gateway | Midtrans (sandbox, belum ACC) + Mayar |

## 3. User Story

### 3.1 Pelanggan (Customer)

| ID | User Story | Prioritas |
|----|------------|-----------|
| C1 | Sebagai pelanggan, saya dapat mencari produk berdasarkan kategori, tag, dan rentang harga | P0 |
| C2 | Sebagai pelanggan, saya dapat melihat detail produk termasuk varian (harga, stok, gambar per varian) | P0 |
| C3 | Sebagai pelanggan, saya dapat menambahkan produk ke keranjang, mengubah jumlah, dan menghapus item | P0 |
| C4 | Sebagai pelanggan, saya dapat melihat ongkos kirim sebelum checkout | P0 |
| C5 | Sebagai pelanggan, saya dapat checkout dengan kupon, ongkir, asuransi, dan memilih metode pembayaran | P0 |
| C6 | Sebagai pelanggan, saya dapat melakukan pembayaran via Midtrans atau Mayar | P0 |
| C7 | Sebagai pelanggan, saya dapat melacak status pesanan saya | P1 |
| C8 | Sebagai pelanggan, saya dapat mengajukan retur pesanan | P1 |
| C9 | Sebagai pelanggan, saya dapat menyimpan produk ke wishlist | P1 |
| C10 | Sebagai pelanggan, saya dapat mengelola alamat pengiriman | P1 |
| C11 | Sebagai pelanggan, saya dapat menikmati loyalty poin dan referral | P1 |
| C12 | Sebagai tamu, saya dapat mengajukan konsultasi tanpa login dan membalas tiket saya via access token | P2 |
| C13 | Sebagai pelanggan, saya dapat menanyakan produk (Q&A) dan membaca jawaban admin | P2 |

### 3.2 Admin

| ID | User Story | Prioritas |
|----|------------|-----------|
| A1 | Sebagai admin, saya dapat mengelola produk (CRUD, varian, gambar, stok) | P0 |
| A2 | Sebagai admin, saya dapat mengelola kategori produk (pohon, slug, warna) | P0 |
| A3 | Sebagai admin, saya dapat melihat dan mengelola pesanan (status, pembayaran, pengiriman) | P0 |
| A4 | Sebagai admin, saya dapat menyetujui atau menolak retur dan memproses refund | P1 |
| A5 | Sebagai admin, saya dapat melakukan opname stok dan mencatat selisih | P1 |
| A6 | Sebagai admin, saya dapat mengelola artikel blog (CMS) | P1 |
| A7 | Sebagai admin, saya dapat mengelola kupon dan content pages | P1 |
| A8 | Sebagai admin, saya dapat melihat notifikasi (bell) untuk order, kontak, review, konsultasi, stok, sistem | P1 |
| A9 | Sebagai admin, saya dapat mengelola pelanggan dan laporan | P1 |
| A10 | Sebagai admin, saya dapat mengaktifkan 2FA TOTP untuk keamanan akun | P2 |

### 3.3 Tamu / Publik

| ID | User Story | Prioritas |
|----|------------|-----------|
| G1 | Sebagai pengunjung, saya dapat melihat halaman produk, blog, dan konten publik | P0 |
| G2 | Sebagai pengunjung, saya dapat menghubungi toko via contact form | P1 |
| G3 | Sebagai pengunjung, saya dapat mendaftar dan login | P0 |

## 4. Fitur Fungsional

### 4.1 Katalog Produk

- Daftar produk (`/products`) dengan filter kategori, tag, dan rentang harga (`minPrice`/`maxPrice` cache)
- Detail produk (`/products/[slug]`) dengan galeri gambar, varian, opsi (maks 3 grup), stok, berat
- Produk unggulan (`isFeatured`)
- Produk terkait berdasarkan kategori dan tag

### 4.2 Keranjang Belanja

- Cart per user (tidak ada cart guest terpisah di schema)
- CartItem unik per `[cartId, productId, variantId]`
- Pengingat keranjang-tertinggal (`reminderSentAt` anti-spam)
- Kupon dapat diterapkan pada cart

### 4.3 Checkout & Pembayaran

- Checkout dengan alamat pengiriman, ongkos kirim, asuransi (`insuranceFee`)
- OrderNumber unik, status `OrderStatus`: pending/paid/processing/shipped/delivered/cancelled/expired/refunded
- `PaymentStatus`: unpaid/paid/refunded/failed
- `paymentProvider`: mayar / midtrans
- Midtrans Snap (sandbox only, belum ACC produksi)
- Mayar via provider registry
- PDF invoice, notifikasi WhatsApp

### 4.4 Akun Pelanggan

- Registrasi, login, forgot-password, reset-password
- `supabaseId` untuk pencocokan sesi Supabase Auth
- 2FA TOTP hanya untuk admin (`totpSecret`, `totpEnabled`)
- Alamat pengiriman multialamat dengan default
- Loyalty poin (`points`), kode referral (`referralCode`)
- Riwayat transaksi poin (`PointTransaction`: earn/redeem/adjust/referral/refund)
- Referral (`Referral`: owner/referee, rewardPoints, status pending/rewarded/cancelled)
- Wishlist, riwayat pesanan

### 4.5 Konsultasi / Tiket

- Sesi konsultasi untuk user login dan guest (`guestName`, `guestEmail`, `guestPhone`)
- `accessToken` unik untuk akses tamu tanpa login
- Pesan konsultasi dengan lampiran, status baca

### 4.6 Retur & Refund

- `ReturnRequest` dengan status `requested/approved/rejected/refunded`
- Ajukan retur dari halaman pesanan, admin setujui/tolak, tandai `refunded`
- `refundAmount` diisi admin saat approve/refund

### 4.7 Opname Stok

- `StockOpname`: systemStock vs physicalStock, selisih, catatan, pembuat
- Halaman admin `/admin/opname`

### 4.8 Blog & Konten

- `Article` CMS (slug, excerpt, content, coverUrl, published)
- `ContentPage` editable admin (key-value HTML, SEO)
- Halaman statis: about, contact, faq, how-to-order, terms, privacy-policy, return-policy, shipping-policy

### 4.9 Q&A Produk

- `ProductQuestion` dengan jawaban admin, isPublished untuk tampil publik

### 4.10 Notifikasi Admin

- `AdminNotification` type: order/contact/review/consultation/stock/system
- Bell di header admin

### 4.11 Review Produk

- `Review` dengan rating, komentar, gambar, isApproved, satu review per user per produk

### 4.12 Shipping & Geokode

- Shipping quote dari dimensi produk (`dimensi-produk.csv`)
- Berat chargeable (actual vs volumetric)
- API geocode

## 5. Fitur Non-Fungsional

| Kategori | Spesifikasi |
|----------|-------------|
| Keamanan | 2FA TOTP admin, email verified, password hash, role-based access (customer/admin), CSRF protection via Next.js |
| Kinerja | Halaman produk < 2 detik (TTFB), gamber produk dioptimalkan, cache `minPrice`/`maxPrice` untuk filter |
| Skalabilitas | Serverless (Vercel), PostgreSQL/Supabase, indeks pada kolom yang sering difilter |
| Reliabilitas | Pembayaran best-effort (tidak menggagalkan order saat gateway error), low-stock alert anti-spam |
| Kompatibilitas | Modern browser, mobile-first, PWA-ready |
| Aksesibilitas | WCAG 2.1 AA, kontras warna, navigasi keyboard, label ARIA |
| SEO | Slug unik, meta title/desc per produk, sitemap, robots, OG image (`/api/og`) |
| Pemantauan | Admin notification bell, low-stock alert, error boundary |
| Cadangan | Midtrans sebagai provider cadangan (sandbox), Mayar sebagai primary |

## 6. Arsitektur

```
Browser (Next.js 16.3.5 App Router)
        │
        ▼
┌───────────────┐      ┌──────────────────┐
│  (shop) slot  │      │   (auth) slot    │
│  produk, cart │      │  login, register │
└───────────────┘      └──────────────────┘
        │                      │
        ▼                      ▼
┌─────────────────────────────────────────┐
│           Next.js API Routes            │
│  /api/orders, /api/payments/*,          │
│  /api/products, /api/cart, /api/returns │
│  /api/blog, /api/reviews, /api/wishlist │
│  /api/shipping, /api/site-content       │
│  /api/admin/*, /api/cron, /api/geocode  │
│  /api/og                                │
└─────────────────────────────────────────┘
        │
        ▼
┌─────────────────────────────────────────┐
│           Prisma ORM (Prisma 5)         │
│  PostgreSQL / Supabase                  │
│  project olwexymkevbllhyutnfj           │
│  region ap-southeast-1                  │
└─────────────────────────────────────────┘
        │
        ▼
  Gateway Pembayaran (Midtrans / Mayar)
  Email: Resend (domain pending verifikasi)
  WhatsApp: notifikasi
```

### 6.1 Teknologi Stack

| Layer | Teknologi | Versi |
|-------|-----------|-------|
| Frontend | Next.js (App Router) | 16.3.5 (modifikasi) |
| UI Library | React | 19 |
| Styling | Tailwind CSS | v4 |
| Components | Radix UI | — |
| State | Zustand | — |
| Animation | Framer Motion | — |
| Language | TypeScript | — |
| ORM | Prisma | 5 |
| Database | PostgreSQL / Supabase | — |
| Payment | Midtrans Snap + Mayar | — |
| Email | Resend | — |
| Hosting | Vercel | — |

> **Catatan:** AGENTS.md memperingatkan bahwa Next.js 16.3.5 ini versi modifikasi — setiap referensi kode baru harus dicek di `node_modules/next/dist/docs/` terlebih dahulu.

## 7. Alur Data

### 7.1 Alur Checkout & Pembayaran

1. Pelanggan menambahkan produk ke keranjang → `POST /api/cart`
2. Pelanggan ke halaman checkout → hitung ongkir via `POST /api/shipping`
3. Buat Order (status `pending`, paymentStatus `unpaid`) → `POST /api/orders`
4. Generate payment URL via gateway (Mayar invoice / Midtrans Snap) → `POST /api/payments/*`
5. Redirect ke halaman pembayaran hosted gateway
6. Webhook gateway mengupdate `paymentStatus` dan `status` order
7. Kurangi stok setelah pembayaran berhasil → trigger low-stock alert jika diperlukan
8. Kirim notifikasi (email/WhatsApp) dan PDF invoice

### 7.2 Alur Retur & Refund

1. Pelanggan ajukan retur dari halaman pesanan → `POST /api/returns` (status `requested`)
2. Admin meninjau di `/admin/returns` → `PATCH /api/admin/returns`
3. Jika disetujui: status `approved`, order ditandai, `refundAmount` diisi
4. Jika refund diproses: status `refunded`, notifikasi ke pelanggan

### 7.3 Alur Opname Stok

1. Admin input stok fisik di `/admin/opname`
2. Bandingkan dengan `systemStock`, hitung selisih
3. Simpan ke `StockOpname`, update stok produk jika diperlukan

## 8. API

| Endpoint | Method | Deskripsi | Auth |
|----------|--------|-----------|------|
| `/api/products` | GET | Daftar produk dengan filter | Publik |
| `/api/products/[slug]` | GET | Detail produk | Publik |
| `/api/cart` | GET/POST/DELETE | Keranjang belanja | Login |
| `/api/checkout` | POST | Buat order & checkout | Login |
| `/api/payments/*` | POST | Pembayaran Midtrans/Mayar | Login |
| `/api/orders` | GET | Riwayat pesanan user | Login |
| `/api/orders/[orderNumber]` | GET | Detail pesanan | Login |
| `/api/returns` | POST | Ajukan retur | Login |
| `/api/admin/returns` | GET/PATCH | Kelola retur (admin) | Admin |
| `/api/blog` | GET | Daftar artikel | Publik |
| `/api/reviews` | GET/POST | Review produk | Publik/Login |
| `/api/wishlist` | GET/POST/DELETE | Wishlist | Login |
| `/api/shipping` | POST | Quote ongkos kirim | Publik |
| `/api/site-content` | GET | Konten halaman statis | Publik |
| `/api/admin/*` | Berbagai | Admin CRUD produk, kategori, kupon, artikel, opname, pelanggan, laporan, site-settings, content-pages, contact, consultation, reviews | Admin |
| `/api/cron` | POST | Cron job (low-stock alert, dll) | Internal |
| `/api/geocode` | GET | Geokode alamat | Publik |
| `/api/og` | GET | OG image dinamis | Publik |

## 9. Ringkasan Skema DB (Prisma)

| Model | Keterangan |
|-------|------------|
| `User` | Pelanggan & admin, poin, referral code, 2FA TOTP |
| `Category` | Kategori produk (pohon, slug, warna) |
| `Product` | Produk dengan varian, harga min/max cache, fitur unggulan |
| `ProductImage` | Gambar produk |
| `ProductVariant` | Varian produk (harga, stok, opsi kombinasi JsonB) |
| `ProductVariantImage` | Gambar per varian |
| `VariantOptionGroup` | Grup opsi (maks 3 per produk) |
| `VariantOption` | Nilai opsi dalam grup |
| `Address` | Alamat pengiriman pelanggan |
| `Cart` | Keranjang per user |
| `CartItem` | Item keranjang |
| `Order` | Pesanan dengan status & pembayaran |
| `OrderItem` | Item pesanan |
| `Review` | Review produk |
| `Wishlist` | Wishlist |
| `Coupon` | Kupon diskon |
| `ConsultationSession` | Sesi konsultasi (user + guest) |
| `ConsultationMessage` | Pesan konsultasi |
| `ContentPage` | Halaman konten editable admin |
| `ContactMessage` | Pesan kontak dari publik |
| `SiteSetting` | Pengaturan key-value JSON |
| `PointTransaction` | Mutasi poin loyalitas |
| `Referral` | Referral owner/referee |
| `ProductQuestion` | Q&A produk |
| `AdminNotification` | Notifikasi admin (bell) |
| `ReturnRequest` | Ajukan retur |
| `StockOpname` | Opname stok |
| `Article` | Artikel blog |

Enum: `Role` (customer/admin), `OrderStatus`, `ReturnStatus`, `PaymentStatus`.

## 10. Rencana Peluncuran

| Fase | Fitur | Estimasi | Risiko |
|------|-------|----------|--------|
| Fase 1 | Low-stock alert proaktif (bell admin + anti-spam) | 1 sesi | Rendah |
| Fase 2 | Workflow retur & refund (enum `refunded`, UI admin) | 2 sesi | Sedang (ubah enum status) |
| Fase 3 | Stok opname (halaman admin + model `StockOpname`) | 1-2 sesi | Rendah |
| Fase 4 | Blog CMS (A11) atau GA4/GTM analytics (A6) | — | Bergantung kredensial eksternal |

**Prerequisites peluncuran produksi:**
- Midtrans production ACC (saat ini sandbox only)
- Resend domain verifikasi (`jagofarm.dev`, Cloudflare DNS) — email pelanggan saat ini terblokir
- Google OAuth production (mode testing hanya test user)
- Measurement ID GA4 (jika fase 4 dipilih)

**Verifikasi sebelum deploy:** `tsc` 0 error, lint 0, test hijau, deploy Vercel.

## 11. Risiko & Mitigasi

| Risiko | Dampak | Mitigasi |
|--------|--------|----------|
| Midtrans production belum di-ACC | Tidak bisa terima pembayaran produksi | Pakai Mayar sebagai primary, Midtrans cadangan (sandbox) |
| Resend domain verifikasi pending | Email pelanggan terblokir | Best-effort email, tidak memblokir penyimpanan; gunakan WhatsApp sebagai fallback |
| Google OAuth mode testing | Hanya test user bisa login | Minta produksi Google OAuth sebelum launch publik |
| Next.js versi modifikasi | Referensi kode baru mungkin tidak sesuai | Selalu cek `node_modules/next/dist/docs/` sebelum menulis kode |
| Stok menipis tanpa alert proaktif | Penjualan terjebak stok | Implementasikan Fase 1 (low-stock alert dengan anti-spam) |

---

*Dokumen ini dihasilkan dari analisis base codingan nyata dan DB Supabase. Untuk detail implementasi UI, lihat `docs/DESIGN-SYSTEM.md`.*