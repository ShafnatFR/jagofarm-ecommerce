# Outline Dokumen PRD — JagoFarm E-Commerce

> Rencana struktur untuk agen penulisi PRD lengkap. Dokumen akhir: `docs/PRD.md`.
> Bahasa: Indonesia. Sumber analisis: kode nyata (`src/`), skema DB (`prisma/schema.prisma`), dokumen referensi (`docs/`).

---

## 1. Pendahuluan
### 1.1 Latar Belakang
Deskripsi konteks proyek JagoFarm E-Commerce: toko online pertanian/perikanan, stack teknis, hosting Vercel, database Supabase, posisi produk di pasar, dan alasan dokumen PRD dibutuhkan.

### 1.2 Cakupan Dokumen
Apa yang tercakup dan apa yang tidak tercakup dalam PRD ini. Batasan antara fitur sudah ada (v1) dan rencana v2.

### 1.3 Definisi, Singkatan, dan Istilah
Daftar istilah domain (order, varian, opname, konsultasi, poin loyalitas, referral) beserta definisi singkat agar semua penulis dan reviewer menggunakan bahasa yang sama.

---

## 2. Tujuan dan Sukses Produk
### 2.1 Tujuan Bisnis
Tujuan utama meluncurkan dan memelihara platform e-commerce JagoFarm (transaksi, loyalitas pelanggan, efisiensi operasional admin).

### 2.2 Tujuan Pengguna (User Goals)
Kebutuhan utama pelanggan (belanja, pembayaran, pelacakan order, retur, konsultasi) dan admin (kelola produk, order, retur, stok, konten).

### 2.3 Metrik Sukses (KPI)
Metrik yang akan diukur: conversion rate, AOV, jumlah order, retensi pelanggan, waktu resolusi retur, akurasi stok opname, uptime sistem.

### 2.4 Non-Tujuan (Out of Scope)
Fitur yang sengaja tidak di-cover dalam v1 (mis. multi-currency, GA4/analytics, email pelanggan melalui Resend yang masih pending verifikasi domain, Midtrans production belum ACC).

---

## 3. Analisis Pengguna (User Personas)
### 3.1 Pelanggan (Customer)
Profil, kebutuhan, tantangan, dan journey singkat dari browsing hingga penerimaan barang.

### 3.2 Admin Toko
Profil, kebutuhan operasional, dan tugas harian (manajemen produk, order, retur, opname, konten).

### 3.3 Tamu Konsultasi (Guest)
Pengguna yang mengajukan konsultasi tanpa login melalui access token.

---

## 4. User Stories
Daftar user stories dalam format "Sebagai [peran], saya ingin [tindakan], sehingga [manfaat]." Diperoleh dari analisis rute dan fitur nyata di `src/app`.

### 4.1 Berbelanja & Katalog Produk
Browsing produk, filter kategori, detail produk dengan varian, wishlist, pencarian.

### 4.2 Keranjang & Checkout
Manajemen keranjang, kupon, alamat pengiriman, estimasi ongkir, asuransi, checkout.

### 4.3 Pembayaran
Pembayaran via gateway aktif (Mayar production, Midtrans sandbox/cadangan), riwayat pembayaran, invoice PDF.

### 4.4 Akun & Loyalitas
Registrasi, login, profil, alamat, poin loyalitas, kode referral, transaksi poin.

### 4.5 Order & Pengiriman
Lihat detail order, pelacakan pengiriman, riwayat order.

### 4.6 Retur & Refund
Ajukan retur dari halaman order, admin setuju/tolak, status refunded.

### 4.7 Konsultasi / Tiket
Mulai sesi konsultasi (login atau guest), kirim pesan, lihat balasan ahli.

### 4.8 Blog & Konten
Baca artikel/blog, lihat halaman konten statis (about, kontak, FAQ, kebijakan).

### 4.9 Admin — Manajemen Produk
CRUD produk, varian, gambar, kategori, stok, fitur/unfeature produk.

### 4.10 Admin — Order & Pengiriman
Lihat semua order, ubah status, cetak invoice, ekspor data.

### 4.11 Admin — Retur & Opname
Kelola retur, input stok fisik opname, bandingkan dengan sistem.

### 4.12 Admin — Konten & Pengaturan
CMS artikel, halaman konten, pengaturan situs (SiteSetting), notifikasi admin, laporan.

### 4.13 Admin — Keamanan & Pengguna
2FA admin (TOTP), kelola pelanggan, notifikasi bel (bell).

---

## 5. Fitur Produk (Requirement)
Untuk setiap fitur: deskripsi, prioritas (Must/Should/Could/Won't), kriteria terima, dan catatan implementasi dari kode nyata.

### 5.1 Katalog & Produk
Produk, varian (maks 3 grup opsi), gambar, kategori pohon, stok, fitur produk, tag, SEO meta.

### 5.2 Keranjang Belanja
Cart lingering reminder, kupon, simpan keranjang per user.

### 5.3 Checkout & Pesanan
Alamat, ongkir (provinci/kota/kecamatan), asuransi, order number, catatan order.

### 5.4 Pembayaran Dual Provider
Mayar (production) + Midtrans (sandbox/cadangan), provider registry, webhook, status normalisasi, idempotensi.

### 5.5 Akun & Autentikasi
Login/register, lupa/reset sandi, Supabase Auth, Google OAuth (mode testing), 2FA admin TOTP.

### 5.6 Loyalitas & Referral
Poin (earn/redeem/adjust/referral/refund), kode referral, transaksi poin.

### 5.7 Konsultasi & Tiket
Sesi konsultasi, guest access token, pesan, lampiran, status baca.

### 5.8 Retur & Refund
ReturnRequest, alur ajukan-setujui-tolak, status refunded pada order.

### 5.9 Opname Stok
StockOpname, sistem vs fisik, selisih, catatan, admin yang melakukan opname.

### 5.10 Blog & CMS Artikel
Artikel published/draft, slug, cover, SEO, halaman blog.

### 5.11 Halaman Konten & Kebijakan
ContentPage editable admin: about, kontak, FAQ, syarat, kebijakan privasi, pengiriman, retur, cara order.

### 5.12 Notifikasi Admin
AdminNotification (order/contact/review/consultation/stock/system), bell notifikasi, baca/tandai baca.

### 5.13 Ulasan & Tanya Jawab Produk
Review (rating, komentar, gambar, disetujui), ProductQuestion (asker, jawaban admin, published).

### 5.14 Laporan & Ekspor
Laporan admin, ekspor order, statistik.

### 5.15 Wishlist
Tambah/hapus wishlist, lihat daftar favorit.

### 5.16 Fitur Ditunda (v2)
Multi-currency, GA4/GTM, email pelanggan Resend (pending verifikasi domain), Midtrans production ACC, hapus situs tes Kroombox.

---

## 6. Arsitektur Sistem
### 6.1 Stack Teknis
Next.js 16.3.5 App Router (versi modifikasi — lihat `node_modules/next/dist/docs/`), Prisma 5, PostgreSQL/Supabase, React 19, Tailwind CSS v4, Radix UI, Zustand, Framer Motion, TypeScript, Vercel.

### 6.2 Diagram Arsitektur Tingkat Tinggi
Frontend → API Routes → Prisma → Supabase; payment gateway eksternal (Mayar/Midtrans); email via Resend; WhatsApp notifikasi.

### 6.3 Struktur Route (src/app)
Rute shop (produk, keranjang, checkout, order, akun, blog, konten), rute admin, rute auth, rute API, rute callback OAuth.

### 6.4 Model Data (Ringkasan DB Schema)
User, Category, Product, ProductImage, ProductVariant, ProductVariantImage, VariantOptionGroup, VariantOption, Address, Cart, CartItem, Order, OrderItem, Review, Wishlist, Coupon, ConsultationSession, ConsultationMessage, ContentPage, ContactMessage, SiteSetting, PointTransaction, Referral, ProductQuestion, AdminNotification, ReturnRequest, StockOpname, Article. Enum: Role, OrderStatus, ReturnStatus, PaymentStatus.

### 6.5 Arsitektur Pembayaran
Provider registry, Midtrans adapter, Mayar adapter, routing berdasarkan `PAYMENT_PROVIDER` dan `orders.payment_provider`, webhook per provider.

### 6.6 Integrasi Eksternal
Midtrans Snap, Mayar, Resend (email), WhatsApp gateway, Supabase Auth, Google OAuth, shipping quote (provinci/kota/ongkir).

---

## 7. Alur Data & Antarmuka API
### 7.1 Alur Pembelian (Happy Path)
Pelanggan browsing → keranjang → checkout → pembayaran → webhook → order paid → stok berkurang → notifikasi admin → invoice PDF.

### 7.2 Alur Pembayaran Midtrans (Snap)
Create order → create Midtrans transaction → Snap token → Snap.js modal → webhook notification → verifikasi server-side → update order status.

### 7.3 Alur Retur & Refund
Pelanggan ajukan retur → admin tinjau → setujui/tolak → order jadi refunded → poin dikembalikan (opsional).

### 7.4 Alur Opname Stok
Admin input stok fisik → bandingkan sistem → catat selisih ke StockOpname.

### 7.5 Daftar Endpoint API
Tabel endpoint: method, path, deskripsi, auth (public/user/admin), body/query ringkas. Kelompokkan: orders, payments, products, cart, returns, blog, reviews, wishlist, consultation, user, admin/*, shipping, site-content, cron, webhook.

### 7.6 Skema Request/Response Contoh
Contoh payload untuk endpoint kunci (create order, create payment, create return, consult session).

---

## 8. Persyaratan Non-Fungsional
### 8.1 Performa
Waktu respons API, LCP/CLS halaman produk dan checkout, waktu build Vercel.

### 8.2 Keamanan
Verifikasi signature webhook, tidak expose server key ke browser, Rate limiting, input validation (validators.ts), CSRF/auth session, TOTP admin.

### 8.3 Reliabilitas & Idempotensi
Webhook idempotent, tidak ada pengurangan stok ganda, best-effort alert stok, fallback redirect URL saat Snap.js gagal.

### 8.4 Skalabilitas
Provider payment reversible via env, indeks DB pada kolom yang difilter sering.

### 8.5 Aksesibilitas & Kompatibilitas
Dark mode, responsivitas mobile, WCAG dasar, dukungan browser modern.

### 8.6 Observabilitas
Logging, notifikasi admin bell, error handling, health check.

---

## 9. Rencana Peluncuran (Launch Plan)
### 9.1 Fase Peluncuran
Fase 1: fitur inti sudah ada (v1). Fase 2: refund/retur dan opname. Fase 3: blog/analytics (pilihan).

### 9.2 Checklist Sebelum Rilis Produksi
`tsc` 0 error, lint 0, test hijau, build Vercel sukses, Midtrans production belum di-ACC (tetap Mayar), Resend domain pending (email pelanggan terblokir), Google OAuth test user only.

### 9.3 Rollback & Cadangan
Kembalikan `PAYMENT_PROVIDER=mayar` jika diperlukan, cadangkan env production.

---

## 10. Risiko dan Keterbatasan
Daftar risiko dengan mitigasi: Midtrans production belum ACC, Resend domain verifikasi pending, Google OAuth testing mode, Next.js versi modifikasi (wajib cek `node_modules/next/dist/docs/`), situs tes Kroombox gagal/500.

---

## 11. Lampiran
### 11.1 Referensi Dokumen
PRD-BRIEF.md, wacana.md, rancangan-lanjutan.md, midtrans-gateway-plan.md, skema-testing.md, dimensi-produk.csv.

### 11.2 Glosarium
Daftar istilah teknis dan domain.

---

## Kriteria Review PRD
- Setiap fitur memiliki prioritas (Must/Should/Could/Won't) dan kriteria terima yang dapat diuji.
- Semua endpoint API tercantum dengan method, path, dan level otorisasi.
- Skema DB ringkasan mencakup semua model dan enum yang ada di `prisma/schema.prisma`.
- Rute shop, admin, auth, dan API tercakup semua file yang ditemukan di `src/app`.
- Batasan teknis (Midtrans sandbox, Resend pending, Google OAuth testing) disebut secara eksplisit.
- Bahasa Indonesia, format Markdown, konsisten dengan dokumen referensi yang ada.
