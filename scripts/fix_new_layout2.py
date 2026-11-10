from pathlib import Path

path = Path(r'C:\Users\shafnats\Development\jagofarm-ecommerce\src\app\admin\products\new\page.tsx')
text = path.read_text(encoding='utf-8')

# 1) grid cols
text = text.replace(
  'className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]"',
  'className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_340px]"',
  1
)

# 2) sections nav
old_sec = '''  const sections = [
    { id: "info-produk", label: "Informasi Produk" },
    { id: "spesifikasi", label: "Spesifikasi" },
    { id: "deskripsi", label: "Deskripsi" },
    { id: "penjualan", label: "Informasi Penjualan" },
    { id: "pengiriman", label: "Pengiriman" },
    { id: "lainnya", label: "Lainnya" },
  ];'''
new_sec = '''  const sections = [
    { id: "info-produk", label: "Informasi Produk" },
    { id: "gambar", label: "Gambar" },
    { id: "spesifikasi", label: "Spesifikasi" },
    { id: "deskripsi", label: "Deskripsi" },
    { id: "penjualan", label: "Penjualan" },
    { id: "pengiriman", label: "Pengiriman" },
    { id: "lainnya", label: "Pengaturan" },
  ];'''
if old_sec not in text:
    raise SystemExit('sections not found')
text = text.replace(old_sec, new_sec)

# 3) info card - remove Foto block inside, add Gambar card
old_info = '''          <motion.div id="info-produk" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <Card>
              <CardHeader><CardTitle className="text-lg">Informasi Produk</CardTitle></CardHeader>
              <CardContent className="space-y-5">
                <div>
                  <label className="mb-1.5 block text-sm font-medium">Foto Produk</label>
                  <p className="mb-2 text-xs text-on-surface-variant">Upload foto utama dan pendukung produk.</p>
                  <ImageUploader value={images} onChange={setImages} disabled={saving} folder="products" />
                </div>
                <Input label="Nama Produk *" placeholder="Contoh: Paket Hidroponik Pot Vertikal Besar" value={form.name} onChange={(e) => updateField("name", e.target.value)} required />
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Input label="Slug" placeholder="otomatis-dari-nama" value={form.slug} onChange={(e) => updateField("slug", e.target.value)} />
                  <div className="flex items-end gap-2">
                    <div className="flex-1">
                      <Input label="SKU Produk *" placeholder="JF-PROD-001" value={form.sku} onChange={(e) => updateField("sku", e.target.value)} required />
                    </div>
                    <Button type="button" variant="secondary" size="sm" onClick={() => { const s = generateProductSKU(form.name); if (s) setForm(p => ({ ...p, sku: s })); }} disabled={!form.name.trim()} className="mb-0.5 whitespace-nowrap">
                      <Icon name="auto_awesome" size={16} className="mr-1" />Auto
                    </Button>
                  </div>
                </div>
                <ClientErrorBoundary>
                  <OdooCategorySelect label="Kategori *" value={form.category || null} onChange={(v) => updateField("category", v ?? "")} required />
                </ClientErrorBoundary>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div id="spesifikasi" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>'''

new_info = '''          <motion.div id="info-produk" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <Card>
              <CardHeader><CardTitle className="text-lg">Informasi Produk</CardTitle></CardHeader>
              <CardContent className="space-y-5">
                <Input label="Nama Produk *" placeholder="Contoh: Paket Hidroponik Pot Vertikal Besar" value={form.name} onChange={(e) => updateField("name", e.target.value)} required />
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Input label="Slug" placeholder="otomatis-dari-nama" value={form.slug} onChange={(e) => updateField("slug", e.target.value)} />
                  <div className="flex items-end gap-2">
                    <div className="flex-1">
                      <Input label="SKU Produk *" placeholder="JF-PROD-001" value={form.sku} onChange={(e) => updateField("sku", e.target.value)} required />
                    </div>
                    <Button type="button" variant="secondary" size="sm" onClick={() => { const s = generateProductSKU(form.name); if (s) setForm(p => ({ ...p, sku: s })); }} disabled={!form.name.trim()} className="mb-0.5 whitespace-nowrap">
                      <Icon name="auto_awesome" size={16} className="mr-1" />Auto
                    </Button>
                  </div>
                </div>
                <ClientErrorBoundary>
                  <OdooCategorySelect label="Kategori *" value={form.category || null} onChange={(v) => updateField("category", v ?? "")} required />
                </ClientErrorBoundary>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div id="gambar" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.03 }}>
            <Card>
              <CardHeader><CardTitle className="text-lg">Gambar Produk</CardTitle></CardHeader>
              <CardContent>
                <ImageUploader value={images} onChange={setImages} disabled={saving} folder="products" />
              </CardContent>
            </Card>
          </motion.div>

          <motion.div id="spesifikasi" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>'''
if old_info not in text:
    raise SystemExit('info block not found')
text = text.replace(old_info, new_info)

# 4) deskripsi - remove extra subtitle
old_desc_header = '''            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Deskripsi</CardTitle>
                <p className="text-sm text-on-surface-variant">Jelaskan keunggulan, detail, dan informasi penting produk.</p>
              </CardHeader>'''
new_desc_header = '''            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Deskripsi</CardTitle>
              </CardHeader>'''
if old_desc_header in text:
    text = text.replace(old_desc_header, new_desc_header)

# 5) Lainnya card title
old_lainnya = '''          <motion.div id="lainnya" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18 }}>
            <Card>
              <CardHeader><CardTitle className="text-lg">Lainnya</CardTitle></CardHeader>'''
new_lainnya = '''          <motion.div id="lainnya" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18 }}>
            <Card>
              <CardHeader><CardTitle className="text-lg">Pengaturan</CardTitle></CardHeader>'''
if old_lainnya in text:
    text = text.replace(old_lainnya, new_lainnya)

# 6) replace aside with rich preview (no Tips/Aksi cards)
old_aside = r'''        <aside className="space-y-4 xl:sticky xl:top-20 xl:self-start">
          <Card>
            <CardHeader><CardTitle className="text-lg">Preview Produk</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="aspect-square overflow-hidden rounded-xl border border-outline-variant/60 bg-surface-container-low">
                {images[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={images[0]} alt="Preview produk" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full flex-col items-center justify-center gap-2 text-on-surface-variant">
                    <Icon name="image" size={32} />
                    <span className="text-xs">Belum ada foto</span>
                  </div>
                )}
              </div>
              <div>
                <p className="line-clamp-2 text-sm font-semibold text-on-surface">{form.name || "Nama produk"}</p>
                <p className="mt-1 text-base font-bold text-primary">{pricePreview || "Rp0"}</p>
                <p className="mt-1 text-xs text-on-surface-variant">SKU: {form.sku || "-"} · Stok: {hasVariants ? `${combinations.length} varian` : (form.stock || "-")}</p>
              </div>
              <div className="rounded-lg bg-surface-container-low p-3 text-xs text-on-surface-variant">
                <p className="font-medium text-on-surface">Tips Lengkapi Produk</p>
                <ul className="mt-1.5 list-disc space-y-1 pl-4">
                  <li>Foto jelas (rasio 1:1 disarankan)</li>
                  <li>Nama, kategori, SKU, berat & dimensi wajib</li>
                  <li>Isi deskripsi & variasi untuk konversi</li>
                </ul>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-lg">Aksi</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              <Button type="submit" form="product-form" className="w-full" disabled={saving}>{saving ? "Menyimpan..." : "Simpan Produk"}</Button>
              <Link href="/admin/products" className="block"><Button variant="secondary" className="w-full" type="button">Batal</Button></Link>
            </CardContent>
          </Card>
        </aside>'''

new_aside = r'''        <aside className="space-y-4 xl:sticky xl:top-20 xl:self-start">
          <Card>
            <CardHeader><CardTitle className="text-lg">Preview Produk</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="aspect-square overflow-hidden rounded-xl border border-outline-variant/60 bg-surface-container-low">
                {images[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={images[0]} alt="Preview produk" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full flex-col items-center justify-center gap-2 text-on-surface-variant">
                    <Icon name="image" size={32} />
                    <span className="text-xs">Belum ada foto</span>
                  </div>
                )}
              </div>
              {images.length > 1 && (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {images.slice(1, 5).map((url, i) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={i} src={url} alt="" className="h-14 w-14 shrink-0 rounded-lg border border-outline-variant/60 object-cover" />
                  ))}
                </div>
              )}
              <div>
                {form.featured && <span className="mb-2 inline-flex rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">Unggulan</span>}
                <p className="line-clamp-2 text-base font-semibold text-on-surface">{form.name || "Nama produk"}</p>
                <p className="mt-1 text-lg font-bold text-primary">{pricePreview || "Rp0"}</p>
                <p className="mt-1 text-xs text-on-surface-variant">SKU: {form.sku || "-"} · Stok: {hasVariants ? `${combinations.length} varian` : (form.stock || "-")}</p>
              </div>
              {form.shortDescription && (
                <div className="rounded-lg bg-surface-container-low p-3 text-sm text-on-surface-variant whitespace-pre-line">{form.shortDescription}</div>
              )}
              {form.description && (
                <div>
                  <p className="mb-1 text-xs font-medium text-on-surface">Deskripsi</p>
                  <div className="max-h-40 overflow-y-auto rounded-lg border border-outline-variant/40 p-3 text-sm text-on-surface-variant whitespace-pre-line">{form.description}</div>
                </div>
              )}
              <div className="grid grid-cols-2 gap-2 text-xs text-on-surface-variant">
                <div className="rounded-lg bg-surface-container-low p-2"><span className="block text-on-surface-variant/70">Berat</span><span className="font-medium text-on-surface">{form.weight ? `${form.weight} g` : "-"}</span></div>
                <div className="rounded-lg bg-surface-container-low p-2"><span className="block text-on-surface-variant/70">Dimensi</span><span className="font-medium text-on-surface">{form.length || form.width || form.height ? `${form.length||"-"}×${form.width||"-"}×${form.height||"-"} cm` : "-"}</span></div>
              </div>
              {form.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {form.tags.map(tag => (
                    <span key={tag} className="rounded-full bg-surface-container px-2.5 py-0.5 text-xs text-on-surface-variant">{tag}</span>
                  ))}
                </div>
              )}
              <p className="text-[11px] text-on-surface-variant/70">Preview isi form (tampilan setelah disimpan).</p>
            </CardContent>
          </Card>
        </aside>'''
if old_aside not in text:
    raise SystemExit('aside not found')
text = text.replace(old_aside, new_aside)

path.write_text(text, encoding='utf-8')
print('new page fixed')
