import sys
from pathlib import Path

path = Path(r'C:\Users\shafnats\Development\jagofarm-ecommerce\src\app\admin\products\new\page.tsx')
text = path.read_text(encoding='utf-8')

# sections nav
old_sec = "  const sections = [\n    { id: \"info-produk\", label: \"Informasi Produk\" },\n    { id: \"spesifikasi\", label: \"Spesifikasi\" },\n    { id: \"deskripsi\", label: \"Deskripsi\" },\n    { id: \"penjualan\", label: \"Informasi Penjualan\" },\n    { id: \"pengiriman\", label: \"Pengiriman\" },\n    { id: \"lainnya\", label: \"Lainnya\" },\n  ];"
new_sec = "  const sections = [\n    { id: \"info-produk\", label: \"Informasi Produk\" },\n    { id: \"gambar\", label: \"Gambar\" },\n    { id: \"spesifikasi\", label: \"Spesifikasi\" },\n    { id: \"deskripsi\", label: \"Deskripsi\" },\n    { id: \"penjualan\", label: \"Penjualan\" },\n    { id: \"pengiriman\", label: \"Pengiriman\" },\n    { id: \"lainnya\", label: \"Pengaturan\" },\n  ];"
if old_sec in text:
    text = text.replace(old_sec, new_sec)
    print('sections fixed')
else:
    print('sections missing')

# grid cols
text = text.replace(
  'className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]"',
  'className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_340px]"'
)

# move Foto block out of info card and create Gambar card
marker = '                <div>\n                  <label className="mb-1.5 block text-sm font-medium">Foto Produk</label>\n                  <p className="mb-2 text-xs text-on-surface-variant">Upload foto utama dan pendukung produk.</p>\n                  <ImageUploader value={images} onChange={setImages} disabled={saving} folder="products" />\n                </div>\n'
if marker in text:
    text = text.replace(marker, '')
    ins_before = '          <motion.div id="spesifikasi" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>'
    gambar_card = '          <motion.div id="gambar" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.03 }}>\n            <Card>\n              <CardHeader><CardTitle className="text-lg">Gambar Produk</CardTitle></CardHeader>\n              <CardContent>\n                <ImageUploader value={images} onChange={setImages} disabled={saving} folder="products" />\n              </CardContent>\n            </Card>\n          </motion.div>\n\n'
    if ins_before in text:
        text = text.replace(ins_before, gambar_card + ins_before)
        print('gambar moved')
    else:
        print('spesifikasi anchor missing')
else:
    print('foto marker missing')

# Deskripsi subtitle remove
old_desc_header = '            <Card>\n              <CardHeader>\n                <CardTitle className="text-lg">Deskripsi</CardTitle>\n                <p className="text-sm text-on-surface-variant">Jelaskan keunggulan, detail, dan informasi penting produk.</p>\n              </CardHeader>'
new_desc_header = '            <Card>\n              <CardHeader>\n                <CardTitle className="text-lg">Deskripsi</CardTitle>\n              </CardHeader>'
if old_desc_header in text:
    text = text.replace(old_desc_header, new_desc_header)

# Lainnya -> Pengaturan
text = text.replace('<CardHeader><CardTitle className="text-lg">Lainnya</CardTitle></CardHeader>',
                    '<CardHeader><CardTitle className="text-lg">Pengaturan</CardTitle></CardHeader>')

# replace aside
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
if old_aside in text:
    text = text.replace(old_aside, new_aside)
    print('aside replaced')
else:
    print('aside not found')

path.write_text(text, encoding='utf-8')
print('done')
