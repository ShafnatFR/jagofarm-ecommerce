# Brief PRD & Design System — JagoFarm E-Commerce

## Project
- Path: C:/Users/shafnats/Development/jagofarm-ecommerce
- Nama: JagoFarm E-Commerce
- Stack: Next.js 16.3.5 App Router, Prisma 5, PostgreSQL/Supabase (project olwexymkevbllhyutnfj, region ap-southeast-1), React 19, Tailwind CSS v4, Radix UI, Zustand, Framer Motion, TypeScript
- Hosting: Vercel (jagofarm-ecommerce.vercel.app)
- Repo: github.com/ShafnatFR/jagofarm-ecommerce (branch main)
- Bahasa: Indonesia

## Database (prisma/schema.prisma) — model kunci
User (supabaseId, role customer/admin, points, referralCode, totpSecret, totpEnabled), Category (tree, parentId, color, slug), Product (categoryId, basePrice, discountPrice, sku, weightGram, stock, hasVariants, minPrice, maxPrice, isFeatured, tags), ProductImage, ProductVariant (price, discountPrice, stock, optionCombination JsonB), ProductVariantImage, VariantOptionGroup (max 3 per produk), VariantOption, Address, Cart, CartItem, Order (OrderStatus: pending/paid/processing/shipped/delivered/cancelled/expired/refunded; PaymentStatus; paymentProvider mayar/midtrans; insuranceFee; shippingCost; orderNumber), OrderItem, Review, Wishlist, Coupon, ConsultationSession (guest + accessToken), ConsultationMessage, ContentPage, ContactMessage, SiteSetting (key-value JSON), PointTransaction (earn/redeem/adjust/referral/refund), Referral (owner/referee, rewardPoints), ProductQuestion, AdminNotification (type order/contact/review/consultation/stock/system), ReturnRequest (ReturnStatus requested/approved/rejected/refunded), StockOpname (system vs physical stock), Article (blog)

## Routes (src/app)
Shop: /products, /products/[slug], /cart, /checkout, /orders/[orderNumber], /wishlist, /search, /account/*, /blog, /about, /contact, /faq, /how-to-order, /terms, /privacy-policy, /return-policy, /shipping-policy
Admin: /admin/*, /admin/products, /admin/orders, /admin/returns, /admin/opname, /admin/articles, /admin/coupons, /admin/customers, /admin/categories, /admin/reports, /admin/site-settings, /admin/content-pages, /admin/contact, /admin/consultation, /admin/reviews
Auth: /login, /register, /forgot-password, /reset-password, /auth/callback
API: /api/orders, /api/payments/* (Midtrans + Mayar via provider registry), /api/products, /api/cart, /api/returns, /api/blog, /api/reviews, /api/wishlist, /api/shipping, /api/site-content, /api/admin/*, /api/cron, /api/geocode, /api/og

## Fitur utama yang sudah ada
Multi-variant produk (maks 3 opsi grup), loyalty poin + referral, konsultasi/tiket (guest + access token), blog CMS, retur/refund workflow, opname stok, low-stock alert, payment dual provider (Midtrans Snap + Mayar), shipping quote, email template Resend, notifikasi WhatsApp, PDF invoice, admin notification bell, 2FA admin TOTP, content pages editable admin, Q&A produk, wishlist, cart lingering reminder

## Dokumen referensi yang ada
- docs/wacana.md — rencana update v2 (fitur ditunda)
- docs/rancangan-lanjutan.md — audit fase 1-4 (A3 low-stock, refund/retur, opname, blog/GA4)
- docs/midtrans-gateway-plan.md — aktivasi Midtrans sebagai provider cadangan
- docs/dimensi-produk.csv — dimensi produk untuk shipping
- docs/skema-testing.md — 4 lapis testing (L1 unit, L2/L3 e2e, L4 smoke)

## Harapan user
- PRD dan Design System ditulis dalam Bahasa Indonesia
- Format Markdown
- PRD mencakup: latar belakang, tujuan, user story, fitur, arsitektur, alur data, API, DB schema ringkasan, non-fungsional, rencana peluncuran
- Design System mencakup: prinsip visual, warna, tipografi, komponen UI, aturan layout, responsivitas, dark mode, accessibility, contoh implementasi Tailwind
- Dihasilkan dari analisis base codingan nyata dan DB Supabase, bukan asumsi
- Simpan ke file di project (docs/PRD.md dan docs/DESIGN-SYSTEM.md)

## Constraint
- Next.js 16.3.5 versi modifikasi — setiap referensi kode baru harus cek node_modules/next/dist/docs/ (per AGENTS.md)
- Midtrans production belum di-ACC (sandbox only)
- Resend domain verifikasi masih pending (email pelanggan terblokir)
- App dalam mode testing Google OAuth (hanya test user)
