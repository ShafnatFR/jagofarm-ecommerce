# Catatan Riset — Base Code JagoFarm E-Commerce

Dihasilkan dari analisis source code aktual (bukan asumsi). Referensi: `docs/PRD-BRIEF.md`, `prisma/schema.prisma`, `src/lib/*`, `src/app/api/*`, `src/components/*`, `src/app/globals.css`, `src/app/layout.tsx`.

## 1. Arsitektur Sistem dan Stack

- **Framework**: Next.js 16.3.5 (App Router), React 19, TypeScript
- **Styling**: Tailwind CSS v4 (konfigurasi melalui `@theme` di `src/app/globals.css`, tidak ada `tailwind.config.ts`)
- **ORM / DB**: Prisma 5, PostgreSQL via Supabase (project `olwexymkevbllhyutnfj`, region `ap-southeast-1`)
- **Auth**: Supabase Auth (kolom `supabaseId` pada `User` untuk pencocokan sesi tanpa mengandalkan email); Google OAuth dalam mode testing
- **UI**: Radix UI (slot, select, dialog, dll.), Framer Motion (animasi), Material Symbols (ikon)
- **State**: Zustand (cart store), `useSyncExternalStore` (tema)
- **Pembayaran**: Dual provider — Midtrans Snap (legacy + baru) dan Mayar (provider cadangan/aktif) melalui registry provider-agnostik di `src/lib/payments/index.ts`
- **Email**: Resend (template di `src/lib/email-templates`); domain verifikasi masih pending → email pelanggan terblokir
- **WhatsApp**: Notifikasi pembayaran & bantuan checkout (`wa.me`)
- **Pengiriman**: Shipping quote via API kurir (RajaOngkir V2, `WAREHOUSE_CITY_ID` default `5099` = Sukapura/Dayeuhkolot/Bandung); kurir: JNE, POS, TIKI, SICEPAT, JNT, ANTERAJA, NINJA, LION, WAHANA, PANDU
- **Lainnya**: Google Sheets sync (best-effort), PDF invoice, OG image API (`/api/og`), Cron API (`/api/cron`)
- **Hosting**: Vercel (`jagofarm-ecommerce.vercel.app`)
- **Repo**: github.com/ShafnatFR/jagofarm-ecommerce (branch `main`)
- **Bahasa**: Indonesia

### Alur data singkat
Pelanggan browsing produk → keranjang (Zustand, lingering reminder) → checkout 3 langkah (alamat → kurir → pembayaran) → pesanan dibuat (`/api/orders`) → transaksi gateway (`/api/payments/create`) → pembayaran selesai → webhook gateway (`/api/payments/webhook`) mengubah status ke `paid` → email + WhatsApp notifikasi → poin loyalty ditambahkan → spreadsheet sinkronisasi.

## 2. Model DB Utama dan Relasi

**Enums**
- `Role`: `customer`, `admin`
- `OrderStatus`: `pending`, `paid`, `processing`, `shipped`, `delivered`, `cancelled`, `expired`, `refunded`
- `PaymentStatus`: `unpaid`, `paid`, `refunded`, `failed`
- `ReturnStatus`: `requested`, `approved`, `rejected`, `refunded`

**Model inti**
- `User` — id (uuid), name, email (unique), phone, passwordHash, `supabaseId` (unique), role (default customer), image/avatar, emailVerified, timestamps. Loyalty: `points`, `referralCode` (unique). 2FA admin: `totpSecret`, `totpEnabled`. Relasi: addresses, orders, cart, reviews, wishlists, returnRequests, consultationSessions, pointTransactions, referralsOwned, referralAsReferee.
- `Category` — pohon kategori (`parentId` self-relation), name, slug (unique), color (hex), description, imageUrl, sortOrder, isActive. Relasi: products, children.
- `Product` — categoryId, name, slug (unique), description, shortDesc, basePrice (Decimal 12,2), discountPrice, sku (unique), weightGram, dimensi (length/width/heightCm), stock, `lastStockAlertAt`, `hasVariants` (jika true stok dihitung dari varian aktif), minPrice/maxPrice (cache filter), isActive, isFeatured, tags, metaTitle/metaDesc. Relasi: images, variants, optionGroups, orderItems, cartItems, reviews, wishlists, questions, opnames. Index: categoryId, slug, isActive+isFeatured, hasVariants+minPrice+maxPrice.
- `ProductImage` — productId, url, altText, sortOrder, isPrimary. Cascade delete.
- `ProductVariant` — productId, name, sku (unique), price (absolut per varian), discountPrice, stock, weightGram, isActive, sortOrder, `optionCombination` (JsonB, kombinasi multi-dimensi). Relasi: images, orderItems, cartItems.
- `ProductVariantImage` — variantId, url, altText, sortOrder, isPrimary.
- `VariantOptionGroup` — productId, name (maks 3 grup/produk, standar Shopify), sortOrder. Relasi: options. Unique [productId, name].
- `VariantOption` — groupId, value, sortOrder. Unique [groupId, value].
- `Address` — userId, label, recipientName, phone, province/city/district (+ ID rajaongkir opsional), postalCode, detail, isDefault. Relasi: orders.
- `Cart` — userId (unique), couponId, reminderSentAt (cart-terginggal). Relasi: items.
- `CartItem` — cartId, productId, variantId (nullable), quantity. Unique [cartId, productId, variantId].
- `Order` — orderNumber (unique, format `JF-YYMMDD-XXXX`), userId, shippingAddressId, status, paymentStatus, paymentMethod, `paymentProvider` (mayar/midtrans), `paymentRef`, `paymentUrl`, shipping courier/service/cost, insuranceFee, shipping ETD, bobot/chargeable weight, `shippingQuoteSnapshot` (JsonB), trackingNumber, subtotal, discount, total, notes, couponId, paidAt/shippedAt/deliveredAt. Index: userId, status.
- `OrderItem` — orderId, productId, variantId (nullable), quantity, price, total.
- `Review` — userId, productId, rating, comment, imageUrl, isApproved (default false). Unique [userId, productId].
- `Wishlist` — userId, productId. Unique [userId, productId].
- `Coupon` — code (unique), description, discountType (percentage/fixed), discountValue, minOrderValue, maxDiscount, usageLimit, usedCount, isActive, startsAt, expiresAt.
- `ConsultationSession` — userId (nullable, guest), status, expertName, sessionRef (unique), metadata (JsonB), guestName/guestEmail/guestPhone, `accessToken` (unique, untuk konsultasi tanpa login). Relasi: messages.
- `ConsultationMessage` — sessionId, senderType (user/expert/system), senderId, content, attachments (String[]), metadata, isRead.
- `ContentPage` — slug (unique), title, seoTitle, seoDesc, contentHtml (editor), isActive. (Halaman kebijakan, tentang, dll. diedit admin.)
- `ContactMessage` — name, email, phone, topic, subject, message, status (unread/read), emailSent/emailError, ipAddress, readAt.
- `SiteSetting` — key (id, VarChar 50), value (Json). Contoh `home_hero`.
- `PointTransaction` — userId, amount (positif earn / negatif redeem), balance (saldo setelah transaksi), type (earn/redeem/adjust/referral/refund), note, orderId.
- `Referral` — ownerId, refereeId (unique — 1x pakai), code, rewardPoints, status (pending/rewarded/cancelled), orderId, rewardedAt.
- `ProductQuestion` — productId, userId (nullable), askerName, question, answer (nullable), answeredBy, answeredAt, isPublished.
- `AdminNotification` — type (order/contact/review/consultation/stock/system), title, body, href, isRead, readAt.
- `ReturnRequest` — orderId, userId, reason, status (ReturnStatus), adminNote, refundAmount.
- `StockOpname` — productId, systemStock, physicalStock, difference, createdBy. (Fase 3)
- `Article` — title, slug (unique), excerpt, content, coverUrl, published. (Fase 4 / blog CMS)

## 3. Fitur Utama dan Alur Pengguna

**Belanja & katalog**
- Lihat produk di `/products` dengan filter kategori, pencarian, urutan (newest, harga asc/desc, nama A-Z/Z-A, populer), tampilan grid/list, pagination (limit 12).
- Detail produk `/products/[slug]` dengan galeri varian, rentang harga untuk produk bervarian, tombol "Pilih Varian" atau "Tambah ke keranjang".
- Wishlist (`/api/wishlist`, toggle optimistic + rollback), cart (Zustand, addItem).

**Checkout & pembayaran**
- `/checkout`: 3 langkah (1. Alamat pengiriman, 2. Pilih kurir + asuransi proteksi barang Rp10.000, 3. Pembayaran). Kupon dapat diterapkan. Total = subtotal − diskon + ongkir + asuransi. Gratis ongkir di atas subtotal Rp200.000.
- Buat order via `POST /api/orders`, lalu `POST /api/payments/create` dengan `orderNumber`. Provider dipilih dari `order.paymentProvider` atau env `PAYMENT_PROVIDER` (fallback kredensial: Mayar → Midtrans).
- Midtrans: Snap token, redirect URL, clientKey. Order dengan `midtransToken` sudah ada → token lama dipakai ulang (idempoten, Snap order_id sekali pakai).
- Mayar: hosted checkout URL (`paymentUrl`), `paymentRef`, `expiredAt`.
- Webhook: `POST /api/payments/webhook` (Midtrans legacy, signature SHA512) dan `POST /api/payments/webhook/[provider]` (Mayar verifikasi ulang ke API Mayar + signature URL/header; Midtrans via dispatcher). Transisi idempoten, tidak pernah downgrade order yang sudah paid. Saat berubah ke paid: email "pembayaran diterima" (Resend, best-effort), WhatsApp, poin loyalty (`addPointsSafe`), sinkronisasi Google Sheets.

**Pasca pembelian**
- Halaman detail pesanan `/orders/[orderNumber]`. Status berurutan pending → paid → processing → shipped → delivered; atau cancelled/expired/refunded.
- Retur / refund: `ReturnRequest` (requested → approved/rejected/refunded), admin menentukan `refundAmount`.
- Loyalty poin: `PointTransaction` (earn dari belanja, redeem, adjust, referral, refund). Referral kode unik per user, referee hanya bisa pakai 1x.

**Lainnya**
- Konsultasi/tiket (`/consultation`): login atau guest dengan `accessToken`, pesan + lampiran, admin menjawab.
- Blog CMS (`/blog`, `Article` published), halaman konten admin-editabel (`ContentPage`, `SiteSetting`).
- Q&A produk (`ProductQuestion`), ulasan (`Review` dengan isApproved), notifikasi admin bell (`AdminNotification`), opname stok (`StockOpname`), low-stock alert (`lastStockAlertAt`).
- 2FA admin TOTP, cart lingering reminder (`reminderSentAt`).

## 4. Endpoint API Penting

| Endpoint | Method | Tujuan |
|---|---|---|
| `/api/orders` | POST | Buat pesanan dari keranjang (alamat, kurir, ongkir, asuransi, kupon, catatan) |
| `/api/payments/create` | POST | Buat/ulang transaksi pembayaran (Midtrans Snap atau Mayar) untuk order pending |
| `/api/payments/webhook` | POST | Notifikasi Midtrans legacy (signature SHA512, idempoten) |
| `/api/payments/webhook/[provider]` | POST | Webhook provider (Mayar verifikasi ulang API; Midtrans lewat dispatcher) |
| `/api/payments/active-provider` | GET | Label provider aktif untuk tampilan checkout |
| `/api/products` | GET | Daftar produk dengan filter/search/sort/pagination |
| `/api/cart`, `/api/cart/coupon` | GET/POST/DELETE | Keranjang dan terapkan/hapus kupon |
| `/api/wishlist` | GET/POST/DELETE | Wishlist toggle |
| `/api/shipping/cost` | POST | Quote ongkir (kota tujuan, bobot) |
| `/api/returns` | — | Workflow retur / refund |
| `/api/blog` | — | Artikel CMS |
| `/api/reviews` | — | Ulasan produk |
| `/api/user/addresses` | GET | Alamat pengiriman user |
| `/api/admin/*` | — | Admin: produk, orders, returns, opname, articles, coupons, customers, categories, reports, site-settings, content-pages, contact, consultation, reviews |
| `/api/cron`, `/api/geocode`, `/api/og` | — | Cron, geokode, OG image |

## 5. Komponen UI yang Ada dan Varian

- **Button** (`src/components/ui/button.tsx`) — `cva`. Variants: `primary`, `secondary`, `accent`, `ghost`, `destructive`. Sizes: `sm`, `md`, `lg`, `icon`. Props: `asChild`, standar `ButtonHTMLAttributes`. Default variant `primary`, size `md`.
- **Card** (`src/components/ui/card.tsx`) — `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter`. Base: `rounded-lg border bg-card text-card-foreground shadow-sm`.
- **ProductCard** (`src/components/product/product-card.tsx`) — client. Props: `product` (id, name, slug, price, discountPrice, image, rating, reviewCount, category, isFeatured, weightGram, hasVariants, minPrice, maxPrice), `index`, `isWishlisted`, `onWishlistChange`. Fitur: dual price (IDR ± USD), badge diskon / "Unggulan", wishlist optimistic + rollback + toast, add to cart (produk non-varian) atau link "Pilih Varian" (produk bervarian), animasi framer-motion.
- **Navbar** (`src/components/layout/navbar.tsx`) — client, sticky, blur. Brand logo + tagline, search bar (⌘K shortcut), nav links (Toko, Konsultasi), aksi trailing (hamburger mobile, search, ThemeToggle, wishlist, cart dengan badge jumlah item, account circle / Masuk-Daftar / Keluar). MobileNav terpisah. Autentikasi via Supabase client.
- **ThemeToggle** (`src/components/ui/theme-toggle.tsx`) — client. Mode: `light` / `dark` / `system`. Varian `icon` (tombol tunggal) dan `menu` (tiga opsi radio). Simpan ke localStorage, event kustom `jagofarm:theme-mode` untuk tab lain, anti-kedip skrip di root layout sebelum paint. `useSyncExternalStore` baca kelas `.dark` pada `<html>`.

Komponen pendukung yang dirujuk: `Icon` (Material Symbols), `Skeleton`, `ProductFilters`, `Badge`, `Select`, `Input`, `ConfirmDialog`, `AdminErrorState`, `AdminRefreshButton`, `Toaster` / `use-toast`, `CartProvider` (cart-store).

## 6. Keputusan Desain (dari kode)

**Warna (Design Tokens di `globals.css` @theme + `src/lib/constants.ts` DESIGN_TOKENS)**
- Primary: `#123F2D` (Deep Forest Green); on-primary: `#FFFFFF`
- Secondary: `#66885D`; accent/lime: `#C9DC94` (Gold dalam constants, terwujud sebagai lime di theme)
- Surface/background: `#F4F0E6` (cream), `#FBFAF6` (paper), surface-container low `#F5F2E9`
- On-surface / ink: `#123B2B`; on-surface-variant: `#556560`
- Outline: `rgba(18, 63, 45, 0.22)`, outline-variant: `0.12`
- Error: `#B91C1C`; destructive
- Dark mode (kelas `.dark` pada `<html>`): background `#04110C`, surface `#0D2118`, primary `#2D7A56`, teks `text-primary` dipaksa `#9ECF74` di gelap agar kontras 8.9:1

**Tipografi**
- Judul / harga: Cormorant Garamond (serif) — variabel `--font-cormorant`
- Body / label: Manrope (sans-serif) — variabel `--font-manrope`
- Muat via `next/font/google` di `layout.tsx`; skala teks didefinisikan sebagai CSS custom property (`--text-headline-lg`, `--text-body-md`, `--text-price-md`, dll.) dengan ukuran, line-height, letter-spacing, font-weight

**Spacing & Radius**
- `--radius`: `0.75rem` (base), sm/md/lg/xl/2xl/3xl
- `--spacing-margin`: `2rem`; `--spacing-gutter`: `1.25rem`; `--spacing-space-xl`: `2.5rem`; mobile margin `1rem`

**Dark mode**
- Tailwind v4: `@custom-variant dark (&:where(.dark, .dark *))`; skrip anti-kedip di `<head>` sebelum paint pertama.
- Override literal hex di gelap (`.dark .bg-white`, `.dark .text-slate-900`, `.dark .bg-green-100`, dll.) karena nilai literal tidak menyesuaikan otomatis.

**Status & label (Indonesia)**
- Order status colors: pending `bg-yellow-100 text-yellow-800`, paid `bg-blue-100 text-blue-800`, processing `bg-indigo-100`, shipped `bg-purple-100`, delivered `bg-green-100`, cancelled `bg-red-100`, expired `bg-gray-100`
- Payment methods: credit_card, bank_transfer, ewallet, qris, cstore
- Shipping couriers: JNE, POS, TIKI, SICEPAT, JNT, ANTERAJA, NINJA, LION, WAHANA, PANDU (logo di `/images/couriers/`)
- Asuransi: Rp10.000 (`INSURANCE_FEE`); gratis ongkir di atas Rp200.000 (`FREE_SHIPPING_THRESHOLD`)
- Nomor pesanan: `JF-YYMMDD-XXXX` (WIB, bukan UTC server)
- Pagination default limit: 12 (produk), 5 (review), 10 (order)
- Rating: 1–5 dengan label Sangat Buruk … Sangat Baik

**Constraint yang perlu diingat saat menulis PRD / Design System**
- Midtrans production belum di-ACC (sandbox only).
- Resend domain verifikasi pending → email pelanggan terblokir (best-effort, tidak memblokir alur).
- Google OAuth mode testing (hanya test user).
- Setiap referensi kode baru harus cek `node_modules/next/dist/docs/` (per `AGENTS.md`, Next.js 16.3.5 versi modifikasi).
