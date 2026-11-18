# Outline Dokumen Design System — JagoFarm E-Commerce

> Rencana struktur untuk agen penulisi Design System lengkap. Dokumen akhir: `docs/DESIGN-SYSTEM.md`.
> Bahasa: Indonesia. Dasar: komponen nyata di `src/components/ui`, stack Tailwind CSS v4 + Radix UI, Next.js App Router.

---

## 1. Pendahuluan
### 1.1 Tujuan Design System
Jelaskan tujuan: konsistensi visual dan interaksi di seluruh halaman shop dan admin, mempercepat pengembangan fitur baru, pedoman bagi pengine dan desainer.

### 1.2 Cakupan
Apa yang tercakup (prinsip, warna, tipografi, komponen, layout, responsivitas, dark mode, accessibility, contoh implementasi Tailwind) dan apa yang tidak.

### 1.3 Stack dan Alat
Next.js 16.3.5 App Router, React 19, Tailwind CSS v4, Radix UI, Framer Motion, TypeScript, lucene-react (ikon), shadcn/ui-style komponen di `src/components/ui`.

### 1.4 Cara Menggunakan Dokumen Ini
Petunjuk bagi agen penulisi dan pengembang dalam menerapkan standar ini ke dalam kode.

---

## 2. Prinsip Visual & Desain
### 2.1 Prinspi Desain Inti
Kesederhanaan, kejelasan, konsistensi, responsivitas, aksesibilitas, dan kesan toko pertanian/perikanan (natural, terpercaya, modern).

### 2.2 Filosofi Komponen
Komponen atoms/molecules/organisms, komposisi overrides via `className` (Tailwind), tidak ada styling inline yang memaksa, varian prop untuk ukuran/warna.

### 2.3 Etika Penggunaan
Tidak menambahkan dependensi UI baru jika komponen Radix/Tailwind sudah mencakup kebutuhan.

---

## 3. Token & Gaya Dasar
### 3.1 Warna (Color Palette)
Pallete warna primer, sekunder, aksen, latar, permukaan, teks, garis pembatas. Warna semantik: sukses, peringatan, error, info. Contoh implementasi sebagai variabel CSS / Tailwind config.

### 3.2 Tipografi
Font utama dan pengganti, ukuran font (text-xs s.d. text-6xl), tinggi baris, bobot font, gaya judul/subjudul/teks tubuh, label, caption, monospace untuk kode/nomor.

### 3.3 Spasi & Tata Letak Dasar
Skala spasi (padding, margin, gap), radius sudut (border-radius), bayangan (shadow), ketebalan garis (border-width), opacity.

### 3.4 Ikonografi
Kumpulan ikon yang digunakan, ukuran standar, warna ikon, cara menambahkan ikon baru.

### 3.5 Bayangan & Kedalaman (Elevation)
Tingkat bayangan untuk kartu, dropdown, dialog, tooltip, toast.

---

## 4. Komponen UI (Dari `src/components/ui`)
Setiap komponen: deskripsi, prop penting, varian, status (default/hover/focus/disabled/loading), contoh kode Tailwind, catatan Radix.

### 4.1 Tombol (Button)
Varian: default, primary, secondary, destructive, outline, ghost, link, size (sm/default/ lg), state loading.

### 4.2 Masukan Teks (Input)
Input teks, email, sandi, nomor, label, placeholder, error message, disabled.

### 4.3 Kartu (Card)
Card dengan header/title/description/content/footer, padding standar, bayangan.

### 4.4 Badge & Label
Badge untuk status (stok habis, menipis, aktif, nonaktif), varian warna, ukuran.

### 4.5 Dialog & Sheet
Dialog konfirmasi (hapus, retur), sheet untuk filter atau formulir pendek, trigger dan penutupan.

### 4.6 Dropdown Menu
Menu aksi admin (edit/hapus produk, setujui/tolak retur), item dengan ikon dan pemisah.

### 4.7 Select & Pseudo-Select
Pilih kategori, kurir, layanan pengiriman, varian produk, opsi dengan pencarian.

### 4.8 Tabel (Table)
Tabel admin (produk, order, retur, pelanggan), sorting, pagination, baris sorot, sel kosong.

### 4.9 Tabs
Tab navigasi halaman admin dan detail produk (deskripsi, ulasan, tanya jawab).

### 4.10 Separator & Tanggal
Pemisah konten, format tanggal Indonesia.

### 4.11 Skeleton & Loading
Placeholder loading untuk produk, daftar order, artikel saat data fetching.

### 4.12 Toast & Pemberitahuan
Toast sukses/error (use-toast), toaster posisi, notifikasi bell admin.

### 4.13 Avatar & Gambar
Avatar user/admin, gambar produk dengan fallback, lazy loading, aspect ratio.

### 4.14 Pagination
Paginasi daftar produk, order, artikel, ulasan.

### 4.15 Theme Toggle
Toggle gelap/terang, penyimpanan preferensi, deteksi sistem.

---

## 5. Komponen Halaman & Layout
### 5.1 Layout Root & Shell
Root layout, font dan metadata, provider (Theme, Toaster, Query/Auth jika ada), strukture head.

### 5.2 Header & Navigasi Shop
Logo, pencarian, keranjang (badge jumlah), login/akun, menu kategori.

### 5.3 Footer Shop
Tautan kebijakan, kontak, media sosial, copyright.

### 5.4 Layout Admin
Sidebar admin, header admin (notifikasi bell, profil, logout), halaman konten admin.

### 5.5 Halaman Utama (Hero)
Hero section, produk unggulan, kategori, promo, artikel terbaru.

### 5.6 Halaman Katalog Produk
Grid produk, filter kategori, sortir, pencarian, kartu produk.

### 5.7 Halaman Detail Produk
Galeri gambar, varian, harga, stok, tombol beli, ulasan, tanya jawab, produk terkait.

### 5.8 Keranjang & Checkout
Daftar item keranjang, ringkasan biaya, kupon, alamat, ongkir, asuransi, metode pembayaran, tombol bayar.

### 5.9 Halaman Akun
Profil, alamat, pesanan, poin, referral, keamanan (2FA).

### 5.10 Halaman Konsultasi
Formulai ajukan konsultasi, ruang obrolan, daftar sesi, access token guest.

### 5.11 Halaman Admin (Dashboard, Produk, Order, Retur, Opname, Artikel, Kupon, Pelanggan, Laporan, Pengaturan, Kontak, Ulasan, Konsultasi)
Struktur halaman admin konsisten: header, aksi tambah, tabel, filter, detail modal.

### 5.12 Halaman Auth & Kebijakan
Login, register, lupa/reset sandi, about, kontak, FAQ, syarat, privasi, pengiriman, retur, cara order.

---

## 6. Aturan Tata Letak & Responsivitas
### 6.1 Breakpoint
Tailwind breakpoints: sm, md, lg, xl, 2xl. Penggunaan di shop dan admin.

### 6.2 Grid & Susunan
Grid produk (1 kolom mobile → 2-4 kolom desktop), flex vs grid, container maksimal lebar.

### 6.3 Tata Letak Admin
Sidebar collapsible, konten utama dengan lebar maksimal, tabel horizontal scroll pada layar kecil.

### 6.4 Responsivitas Komponen
Tombol menumpuk vertikal di mobile, navigasi menjadi drawer, tabel di-scroll horizontal.

### 6.5 Dark Mode
Variabel warna gelap/terang, transisi, gambar yang disesuaikan, simpan preferensi.

---

## 7. Aksesibilitas (Accessibility)
### 7.1 Navigasi Keyboard
Fokus terlihat, urutan tab logis, penutupan dialog dengan Escape.

### 7.2 Aria & Label
Label input, aria-label tombol ikon, role dialog/menu, ara-expanded.

### 7.3 Kontras Warna
Rasio kontras teks terhadap latar sesuai WCAG AA minimum.

### 7.4 Ukuran Sentuh
Area sentuh minimum 44x44 px untuk tombol dan interaksi mobile.

### 7.5 Pengurang Gerakan
Menghormati `prefers-reduced-motion` untuk animasi Framer Motion.

---

## 8. Panduan Implementasi Tailwind
### 8.1 Konfigurasi Tailwind v4
Variabel CSS, custom colors, font, plugin, cara menambahkan utilitas baru.

### 8.2 Contoh Kode Komponen
Contoh lengkap Button, Card, Badge, Input, Dialog, Table dengan Tailwind class dan Radix primitive.

### 8.3 Aturan Penamaan Class
Urutan class Tailwind, hindari @apply berlebihan, gunakan `cn()` / `twMerge` untuk penggabungan class.

### 8.4 Varian Komponen
Pola varian (cva/tailwind-variants atau class manual) untuk ukuran dan warna.

---

## 9. Aturan Penggunaan Gambar & Aset
### 9.1 Gambar Produk
Ukuran standar, aspect ratio, placeholder, optimasi Next.js Image.

### 9.2 Ikon
Kumpulan ikon, ukuran, warna, sumber (lucide-react).

---

## 10. Pemeliharaan & Evolusi
### 10.1 Cara Menambahkan Komponen Baru
Templat komponen, dokumentasi prop, contoh, uji aksesibilitas.

### 10.2 Perubahan Token
Proses memperbarui warna, tipografi, spasi agar tidak merusak halaman existing.

### 10.3 Versi Design System
Catatan versi dan changelog singkat.

---

## Kriteria Review Design System
- Semua komponen di `src/components/ui` tercatat dengan prop, varian, dan contoh kode Tailwind.
- Warna, tipografi, spasi didefinisikan sebagai token yang dapat diterapkan konsisten.
- Breakpoint responsif dan tata layar shop/admin dijelaskan dengan contoh.
- Dark mode dan aksesibilitas (keyboard, aria, kontras, sentuh, reduced motion) tercakup.
- Contoh implementasi Tailwind disertakan untuk komponen utama.
- Bahasa Indonesia, format Markdown, konsisten dengan stack teknis yang ada.
