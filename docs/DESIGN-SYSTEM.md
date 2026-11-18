# Design System — JagoFarm E-Commerce

**Versi:** 1.0  
**Bahasa:** Indonesia  
**Project:** JagoFarm E-Commerce  
**Stack UI:** Next.js 16.3.5 (App Router), React 19, Tailwind CSS v4, Radix UI, TypeScript  
**Path file:** `C:/Users/shafnats/Development/jagofarm-ecommerce/docs/DESIGN-SYSTEM.md`

---

## 1. Prinsip Visual

| Prinsip | Deskripsi |
|---------|-----------|
| **Kesederhanaan Pertanian** | Antarmuka bersih, mudah dibaca, nuansa alam/pertanian. Hindari keterlebihan hias. |
| **Mobile-First** | Semua komponen dirancang untuk ponsel dulu, lalu diperbesar untuk desktop. |
| **Konsistensi** | Warna, tipografi, radius, spasi, dan bayangan digunakan seragam di seluruh halaman. |
| **Aksesibilitas** | WCAG 2.1 AA: kontras warna minimum 4.5:1, navigasi keyboard, label ARIA, fokus terlihat. |
| **Responsivitas** | Breakpoint Tailwind standar (`sm`, `md`, `lg`, `xl`, `2xl`) dengan grid dan stack yang fleksibel. |
| **Dark Mode** | Dukungan penuh mode gelap dengan palet warna terpisah yang disesuaikan. |
| **Kecepatan** | Komponen ringan, tidak ada JavaScript berlebih, gunakan CSS untuk transisi dan animasi. |

## 2. Palet Warna

Warna diimpor sebagai variabel CSS Tailwind (via `globals.css`) dan dapat dipakai sebagai kelas utility Tailwind (mis. `bg-primary`, `text-primary-foreground`).

### 2.1 Warna Primer (Light Mode)

| Nama | HEX | Digunakan untuk | Kelas Tailwind |
|------|-----|-----------------|----------------|
| Primary | `#0F6B3B` | Tombol utama, tautan aktif, header | `bg-primary`, `text-primary` |
| Primary Hover | `#0B5A32` | State hover tombol utama | `hover:bg-primary-hover` |
| Secondary | `#6B7280` | Teks sekunder, ikon non-aktif | `bg-secondary`, `text-secondary` |
| Background | `#FFFFFF` | Latar belakang halaman | `bg-background` |
| Foreground | `#111827` | Teks utama | `text-foreground` |
| Muted | `#F3F4F6` | Latar belakang sekunder, card ringan | `bg-muted` |
| Muted Foreground | `#4B5563` | Teks sekunder, caption | `text-muted-foreground` |
| Border | `#E5E7EB` | Garis pemisah, outline input | `border-border` |
| Success | `#15803D` | Badge stok aman, konfirmasi | `bg-success`, `text-success` |
| Warning | `#D97706` | Badge stok menipis, peringatan | `bg-warning`, `text-warning` |
| Destructive | `#DC2626` | Tombol hapus, status gagal | `bg-destructive`, `text-destructive` |

### 2.2 Warna Dark Mode

| Nama | HEX | Kelas Tailwind |
|------|-----|----------------|
| Background | `#0F172A` | `bg-background` |
| Foreground | `#F8FAFC` | `text-foreground` |
| Muted | `#1E293B` | `bg-muted` |
| Muted Foreground | `#94A3B8` | `text-muted-foreground` |
| Border | `#334155` | `border-border` |
| Primary | `#34D399` | `bg-primary`, `text-primary` |

### 2.3 Warna Kategori (Contoh)

Warna kategori diambil dari kolom `Category.color` (hex `#RRGGBB`) dan ditampilkan sebagai badge di daftar kategori.

```html
<span class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium border border-border/60">
  <span class="w-1.5 h-1.5 rounded-full" style="background-color: #0F6B3B"></span>
  Sayuran Organik
</span>
```

## 3. Tipografi

Font sistem (sans-serif) untuk kecepatan muat tanpa dependencies eksternal.

| Elemen | Ukuran | Berat | Warna | Kelas Tailwind |
|--------|--------|-------|-------|----------------|
| H1 (Judul halaman) | 2rem (32px) | 800 | Foreground | `text-4xl font-bold` |
| H2 (Judul seksi) | 1.5rem (24px) | 700 | Foreground | `text-2xl font-bold` |
| H3 (Judul kartu) | 1.25rem (20px) | 600 | Foreground | `text-xl font-semibold` |
| Teks badan | 1rem (16px) | 400 | Foreground | `text-base` |
| Teks kecil / caption | 0.875rem (14px) | 400 | Muted foreground | `text-sm text-muted-foreground` |
| Label form | 0.875rem (14px) | 500 | Foreground | `text-sm font-medium` |
| Tombol | 0.875rem (14px) | 500 | Primary foreground | `text-sm font-medium` |

### 3.1 Contoh Implementasi

```html
<h1 class="text-4xl font-bold tracking-tight">Produk Unggulan</h1>
<h2 class="text-2xl font-bold mt-6">Kategori</h2>
<p class="text-base text-foreground">Deskripsi produk...</p>
<span class="text-sm text-muted-foreground">Stok: 12</span>
<label class="text-sm font-medium text-foreground">Alamat pengiriman</label>
```

## 4. Komponen UI

Semua komponen menggunakan className Tailwind dan Radix UI untuk logika aksesibilitas (dialog, dropdown, sheet, dll).

### 4.1 Button

Varian: `default`, `secondary`, `destructive`, `outline`, `ghost`, `link`.

```html
<!-- Primary -->
<button class="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary-hover h-10 px-4 py-2">
  Beli Sekarang
</button>

<!-- Secondary -->
<button class="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-secondary text-secondary-foreground hover:bg-secondary-hover h-10 px-4 py-2">
  Batalkan
</button>

<!-- Outline -->
<button class="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-10 px-4 py-2">
  Simpan
</button>

<!-- Destructive -->
<button class="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-destructive text-destructive-foreground hover:bg-destructive-hover h-10 px-4 py-2">
  Hapus
</button>

<!-- Ukuran kecil -->
<button class="... h-9 px-3 text-xs">Kecil</button>
<!-- Ukuran besar -->
<button class="... h-11 px-8 text-lg">Besar</button>
```

### 4.2 Card

Kard produk, artikel, dan informasi.

```html
<div class="rounded-xl border border-border bg-background p-6 shadow-sm hover:shadow-md transition-shadow duration-200">
  <div class="flex flex-col gap-4">
    <h3 class="text-xl font-semibold text-foreground">Judul Kartu</h3>
    <p class="text-sm text-muted-foreground">Deskripsi singkat...</p>
    <div class="mt-4 flex items-center gap-2">
      <button class="...">Tombol Aksi</button>
    </div>
  </div>
</div>
```

### 4.3 Navbar

Header situs dengan logo, navigasi, keranjang, dan profil.

```html
<nav class="fixed top-0 left-0 right-0 z-50 border-b border-border bg-background/80 backdrop-blur-md">
  <div class="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
    <div class="flex items-center gap-2">
      <span class="text-xl font-bold text-primary">JagoFarm</span>
    </div>
    <div class="hidden md:flex items-center gap-6 text-sm font-medium">
      <a href="/" class="text-foreground hover:text-primary">Beranda</a>
      <a href="/products" class="text-foreground hover:text-primary">Produk</a>
      <a href="/blog" class="text-foreground hover:text-primary">Blog</a>
      <a href="/about" class="text-foreground hover:text-primary">Tentang</a>
    </div>
    <div class="flex items-center gap-3">
      <a href="/cart" class="relative p-2 text-foreground hover:text-primary">
        🛒
        <span class="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-destructive px-[0.3px] text-[10px] text-destructive-foreground">3</span>
      </a>
      <button class="...">Masuk</button>
    </div>
  </div>
</nav>
```

Navigasi mobile (`mobile-nav.tsx`) drawer dengan sheet Radix.

### 4.4 Product Card

Kartu produk di halaman daftar dan halaman utama.

```html
<article class="group rounded-xl border border-border bg-background p-4 hover:border-primary/50 transition-colors duration-200">
  <div class="aspect-video overflow-hidden rounded-lg bg-muted mb-3 relative">
    <img src="/produk/contoh.jpg" alt="Sayuran segar" class="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300" loading="lazy" />
    <button class="absolute top-2 right-2 p-2 rounded-full bg-background/90 backdrop-blur text-foreground hover:text-primary transition-colors">
      ♡
    </button>
  </div>
  <div class="flex flex-col gap-2">
    <h3 class="text-base font-semibold text-foreground group-hover:text-primary transition-colors">Sayuran Organik Segar</h3>
    <p class="text-sm text-muted-foreground line-clamp-2">Deskripsi produk singkat...</p>
    <div class="mt-2 flex items-baseline gap-2">
      <span class="text-lg font-bold text-foreground">Rp 25.000</span>
      <span class="text-sm text-muted-foreground line-through">Rp 30.000</span>
      <span class="text-xs font-medium bg-success/10 text-success rounded px-1.5 py-0.5">Diskon</span>
    </div>
    <div class="mt-3 flex items-center gap-2">
      <span class="text-xs text-success font-medium">Stok: 12</span>
    </div>
    <button class="mt-3 w-full ...">Tambah ke Keranjang</button>
  </div>
</article>
```

### 4.5 Badge

```html
<span class="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors border-success text-success bg-success/10">
  Stok Tersedia
</span>
<span class="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors border-warning text-warning bg-warning/10">
  Stok Menipis
</span>
<span class="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors border-destructive text-destructive bg-destructive/10">
  Habis
</span>
```

### 4.6 Input Form

```html
<div class="space-y-2">
  <label class="text-sm font-medium text-foreground">Nama Lengkap</label>
  <input type="text" class="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50" placeholder="Masukkan nama" />
  <p class="text-xs text-destructive">Nama wajib diisi.</p>
</div>
```

### 4.7 Select / Dropdown

Menggunakan Radix UI DropdownMenu.

```html
<div class="...">
  <div class="flex items-center gap-2 rounded-md border border-input bg-background px-3 py-2 text-sm focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2">
    <span class="text-muted-foreground">Pilih kategori</span>
    <svg class="h-4 w-4 text-muted-foreground" ...></svg>
  </div>
</div>
```

### 4.8 Avatar

```html
<div class="relative flex h-9 w-9 shrink-0 overflow-hidden rounded-full">
  <img class="aspect-square h-full w-full object-cover" src="/avatar.jpg" alt="Profil" />
</div>
```

### 4.9 Skeleton (Loading)

```html
<div class="animate-pulse rounded-md bg-muted"></div>
<div class="h-4 w-24 animate-pulse rounded-md bg-muted mb-2"></div>
<div class="h-4 w-full animate-pulse rounded-md bg-muted"></div>
```

### 4.10 Dialog / Modal

Menggunakan Radix UI Dialog. Overlay gelap, panel di tengah.

```html
<!-- Dialog trigger + content disimpan di component terpisah -->
<dialog class="fixed inset-0 z-50 grid place-items-center p-4 md:p-6">
  <div class="fixed inset-0 bg-black/80 backdrop-blur-sm" data-state="open"></div>
  <div class="relative w-full max-w-md rounded-xl border border-border bg-background p-6 shadow-lg">
    <h2 class="text-lg font-semibold text-foreground">Konfirmasi</h2>
    <p class="mt-2 text-sm text-muted-foreground">Anda yakin ingin menghapus item ini?</p>
    <div class="mt-6 flex justify-end gap-2">
      <button class="...">Batal</button>
      <button class="... bg-destructive text-destructive-foreground hover:bg-destructive-hover">Hapus</button>
    </div>
  </div>
</dialog>
```

### 4.11 Sheet (Drawer)

Untuk seluler, navigasi dan filter.

```html
<div class="fixed inset-y-0 right-0 z-50 flex w-full max-w-xs flex-col border-l border-border bg-background shadow-xl">
  <div class="p-4 border-b border-border">
    <h3 class="text-lg font-semibold text-foreground">Filter Produk</h3>
  </div>
  <div class="p-4 space-y-4">...</div>
</div>
```

### 4.12 Notification Bell

Icon lonceng admin dengan indikator notifikasi belum dibaca.

```html
<button class="relative p-2 text-foreground hover:text-primary transition-colors">
  🔔
  <span class="absolute top-1 right-1 flex h-3 w-3 items-center justify-center rounded-full bg-destructive px-[0.2px] text-[8px] text-destructive-foreground">5</span>
</button>
```

## 5. Aturan Layout

### 5.1 Container

```html
<div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
  <!-- konten -->
</div>
```

### 5.2 Grid Produk

| Breakpoint | Jumlah Kolom | Kelas |
|------------|--------------|-------|
| < 640px | 1 | `grid grid-cols-1` |
| 640–1023px | 2 | `grid grid-cols-2` |
| ≥ 1024px | 3–4 | `grid grid-cols-3 md:grid-cols-4` |
| ≥ 1280px | 4–5 | `lg:grid-cols-4 xl:grid-cols-5` |

```html
<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
  <!-- produk cards -->
</div>
```

### 5.3 Halaman Admin

Sidebar kiri (desktop) atau drawer (mobile) + konten kanan.

```html
<div class="flex h-screen overflow-hidden">
  <aside class="hidden lg:flex lg:w-64 border-r border-border bg-background flex-col">...</aside>
  <main class="flex-1 overflow-y-auto bg-background p-4 lg:p-6">...</main>
</div>
```

### 5.4 Spasi (Spacing Scale)

Gunakan skala Tailwind standar: `1` (4px), `2` (8px), `3` (12px), `4` (16px), `6` (24px), `8` (32px), `12` (48px), `16` (64px).

## 6. Responsivitas

- Semua layout mobile-first: style dasar untuk layar kecil, tambahkan breakpoint `md:`/`lg:`/`xl:` untuk layar besar.
- Tabel di layar kecil pakai horizontal scroll (`overflow-x-auto`).
- Navbar pakai drawer di mobile (`< 768px`).
- Grid produk berubah sesuai breakpoint (lihat tabel 5.2).
- Tombol form lebar penuh di mobile, lebar otomatis di desktop.

Contoh:

```html
<div class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
  ...
</div>
<table class="min-w-full overflow-x-auto">
  ...
</table>
```

## 7. Dark Mode

Aktifkan dengan class `dark` pada elemen root (`<html>` atau `<body>`). Semua komponen harus mendukung varian gelap melalui variabel warna Tailwind (`bg-background`, `text-foreground`, `border-border`, `bg-muted`, `text-muted-foreground`).

Contoh penyesuaian manual jika diperlukan:

```html
<div class="bg-background dark:bg-[#0F172A] text-foreground dark:text-[#F8FAFC]">
  Konten...
</div>
```

## 8. Aksesibilitas (A11y)

| Aturan | Implementasi |
|--------|--------------|
| Kontras warna | Minimum 4.5:1 untuk teks normal, 3:1 untuk teks besar |
| Navigasi keyboard | Semua elemen interaktif dapat diakses dengan Tab |
| Fokus terlihat | `focus-visible:ring-2 focus-visible:ring-ring` |
| Label ARIA | `aria-label`, `aria-labelledby`, `aria-describedby` pada tombol dan input |
| Gambar alternatif | `alt` pada setiap `img`, deskriptif |
| Ukuran target sentuh | Minimum 44x44 px untuk tombol dan ikon |
| Skala teks | Mendukung perbesar teks hingga 200% tanpa kerusakan layout |
| Warna bukan satu-satunya indikator | Gabungkan warna dengan ikon atau teks (contoh badge stok) |

Contoh tombol yang dapat diakses:

```html
<button aria-label="Tambah Sayuran Organik ke keranjang" class="...">
  Tambah ke Keranjang
</button>
```

## 9. Contoh Implementasi Tailwind CSS (Halaman Produk)

Berikut contoh lengkap halaman daftar produk dengan komponen design system di atas.

```html
<section class="py-8">
  <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
    <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-8">
      <div>
        <h1 class="text-3xl font-bold text-foreground">Semua Produk</h1>
        <p class="text-sm text-muted-foreground">JagoFarm — hasil pertanian segar langsung dari petani</p>
      </div>
      <div class="flex items-center gap-2">
        <input type="text" placeholder="Cari produk..." class="h-10 rounded-md border border-input bg-background px-3 py-2 text-sm focus-within:ring-2 focus-within:ring-ring" />
        <select class="h-10 rounded-md border border-input bg-background px-3 py-2 text-sm focus-within:ring-2 focus-within:ring-ring">
          <option>Semua Kategori</option>
          <option>Sayuran</option>
          <option>Buah</option>
          <option>Bibit</option>
        </select>
      </div>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      <!-- Produk 1 -->
      <article class="group rounded-xl border border-border bg-background p-4 hover:border-primary/50 transition-colors duration-200">
        <div class="aspect-video overflow-hidden rounded-lg bg-muted mb-3 relative">
          <img src="/produk/sayuran.jpg" alt="Sayuran organik segar" class="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300" loading="lazy" />
          <button class="absolute top-2 right-2 p-1.5 rounded-full bg-background/90 backdrop-blur text-foreground hover:text-primary transition-colors">
            ♡
          </button>
        </div>
        <div class="flex flex-col gap-2">
          <h3 class="text-base font-semibold text-foreground group-hover:text-primary transition-colors">Sayuran Organik Segar</h3>
          <p class="text-sm text-muted-foreground line-clamp-2">Sayuran organik tanpa pestisida, panen hari ini.</p>
          <div class="mt-2 flex items-baseline gap-2">
            <span class="text-lg font-bold text-foreground">Rp 25.000</span>
            <span class="text-sm text-muted-foreground line-through">Rp 30.000</span>
            <span class="text-xs font-medium bg-success/10 text-success rounded px-1.5 py-0.5">Diskon</span>
          </div>
          <div class="mt-3 flex items-center gap-2">
            <span class="inline-flex items-center rounded-full border border-success text-success bg-success/10 px-2.5 py-0.5 text-xs font-semibold">
              Stok: 12
            </span>
          </div>
          <button class="mt-3 w-full inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary-hover h-10 px-4 py-2">
            Tambah ke Keranjang
          </button>
        </div>
      </article>
      <!-- Produk lainnya... -->
    </div>
  </div>
</section>
```

## 10. Tailwind Config (Contoh)

Konfigurasi variabel warna di `globals.css` (Tailwind v4):

```css
@theme {
  --color-primary: 0F6B3B;
  --color-primary-hover: 0B5A32;
  --color-secondary: 6B7280;
  --color-background: #FFFFFF;
  --color-foreground: #111827;
  --color-muted: #F3F4F6;
  --color-muted-foreground: #4B5563;
  --color-border: #E5E7EB;
  --color-success: #15803D;
  --color-warning: #D97706;
  --color-destructive: #DC2626;

  --radius-xl: 0.75rem;
  --radius-md: 0.375rem;
  --radius-full: 9999px;

  --shadow-sm: 0 1px 2px 0 rgb(0 0 0 / 0.05);
  --shadow-md: 0 4px 6px -1px rgb(0 0 0 / 0.1);
}
```

Dark mode ditangani melalui class strategi Tailwind (`dark:`) dan variabel warna terpisah (lihat bagian 6.2).

---

*Dokumen ini dihasilkan dari analisis komponen yang ada di `src/components/` dan skema DB aktual. Untuk kebutuhan fungsional lengkap, lihat `docs/PRD.md`.*