from pathlib import Path

path = Path(r'C:\Users\shafnats\Development\jagofarm-ecommerce\src\app\admin\products\[id]\page.tsx')
text = path.read_text(encoding='utf-8')

old = r'''        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
              <Card>
                <CardHeader><CardTitle className="text-lg">Informasi Produk</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <Input label="Nama Produk" value={form.name} onChange={(e) => updateField("name", e.target.value)} required />
                  <Input label="Slug" value={form.slug} onChange={(e) => updateField("slug", e.target.value)} />
                  <OdooCategorySelect
                    label="Kategori"
                    value={form.category || null}
                    onChange={(v) => updateField("category", v ?? "")}
                    required
                  />
                  <div>
                    <label className="mb-1.5 block text-sm font-medium">Deskripsi Singkat</label>
                    <MarkdownEditor value={form.shortDescription} onChange={(v) => updateField("shortDescription", v)} placeholder="Ringkasan singkat produk…" />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-medium">Deskripsi Lengkap</label>
                    <MarkdownEditor value={form.description} onChange={(v) => updateField("description", v)} placeholder="Detail, keunggulan, isi paket…" height="min-h-[200px]" />
                  </div>
                </CardContent>
              </Card>
            </motion.div>

          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <Card>
              <CardHeader><CardTitle className="text-lg">Harga & Stok</CardTitle></CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Input label="Harga Dasar (Rp)" type="number" value={form.basePrice} onChange={(e) => updateField("basePrice", e.target.value)} required />
                  <Input label="Harga Diskon (Rp)" type="number" value={form.discountPrice} onChange={(e) => updateField("discountPrice", e.target.value)} />
                  <Input label="SKU" value={form.sku} onChange={(e) => updateField("sku", e.target.value)} required />
                  <Input label="Berat (gram)" type="number" value={form.weight} onChange={(e) => updateField("weight", e.target.value)} required />
                  <Input label="Stok" type="number" value={form.stock} onChange={(e) => updateField("stock", e.target.value)} required />
                </div>
                <div className="mt-4">
                  <p className="mb-2 text-sm font-medium">Dimensi Paket (cm)</p>
                  <div className="grid grid-cols-3 gap-3">
                    <Input label="Panjang" type="number" value={form.length} onChange={(e) => updateField("length", e.target.value)} required />
                    <Input label="Lebar" type="number" value={form.width} onChange={(e) => updateField("width", e.target.value)} required />
                    <Input label="Tinggi" type="number" value={form.height} onChange={(e) => updateField("height", e.target.value)} required />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <Card>
              <CardHeader className="flex flex-row items-start justify-between space-y-0">
                <div>
                  <CardTitle className="text-lg">Varian Produk</CardTitle>
                  <p className="text-sm text-on-surface-variant">Opsional — untuk produk dengan beberapa pilihan (ukuran, warna, kemasan).</p>
                </div>
                <Button type="button" variant="secondary" size="sm" onClick={addVariant} disabled={saving}>
                  <Icon name="add" size={16} className="mr-1" /> Tambah Varian
                </Button>
              </CardHeader>
              <CardContent className="space-y-3">
                {variants.length === 0 ? (
                  <div className="rounded-lg border border-dashed p-6 text-center">
                    <Icon name="inventory_2" size={32} className="mx-auto text-on-surface-variant/70" />
                    <p className="mt-2 text-sm text-on-surface-variant">Belum ada varian. Produk akan dijual dalam satu versi saja.</p>
                  </div>
                ) : (
                  variants.map((row, index) => {
                    const rowError = variantErrors[row.id];
                    const modifier = row.priceModifier.trim() ? Number(row.priceModifier) : 0;
                    const finalPrice = hasValidBasePrice && Number.isFinite(modifier) ? basePriceNumber + modifier : null;
                    return (
                      <div key={row.id} className={`rounded-lg border p-3 ${rowError ? "border-destructive" : "border-input"}`}>
                        <div className="mb-2 flex items-center justify-between">
                          <p className="text-sm font-medium">Varian {index + 1}</p>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="text-destructive hover:text-destructive"
                            onClick={() => removeVariant(row.id)}
                            disabled={saving}
                            title="Hapus varian"
                          >
                            <Icon name="delete" size={16} />
                          </Button>
                        </div>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                          <Input label="Nama Varian" placeholder="Contoh: Ukuran L" value={row.name} onChange={(e) => updateVariant(row.id, "name", e.target.value)} disabled={saving} />
                          <Input label="SKU Varian" placeholder="JF-HID-NFT6-L" value={row.sku} onChange={(e) => updateVariant(row.id, "sku", e.target.value)} disabled={saving} />
                          <Input label="Selisih Harga (Rp)" type="number" placeholder="0" value={row.priceModifier} onChange={(e) => updateVariant(row.id, "priceModifier", e.target.value)} disabled={saving} />
                          <Input label="Stok" type="number" placeholder="0" value={row.stock} onChange={(e) => updateVariant(row.id, "stock", e.target.value)} disabled={saving} />
                        </div>
                        <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
                          <p className="text-xs text-muted-foreground">Selisih harga menambah/mengurangi harga dasar varian. Kosongkan = 0.</p>
                          {finalPrice !== null && (
                            <p className="text-xs font-medium text-on-surface-variant">Harga akhir: {formatPrice(finalPrice)}</p>
                          )}
                        </div>
                        {rowError && <p className="mt-1 text-xs text-destructive">{rowError}</p>}
                      </div>
                    );
                  })
                )}
              </CardContent>
            </Card>
          </motion.div>
        </div>

        <div className="space-y-6">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
            <Card>
              <CardHeader><CardTitle className="text-lg">Gambar Produk</CardTitle></CardHeader>
              <CardContent>
                {/* Batas gambar diambil dari default ImageUploader = UPLOAD.MAX_IMAGES_PER_PRODUCT. */}
                <ImageUploader value={images} onChange={setImages} disabled={saving} folder="products" />
              </CardContent>
            </Card>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <Card>
              <CardHeader><CardTitle className="text-lg">Pengaturan</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <label className="flex cursor-pointer items-center justify-between rounded-lg border p-3">
                  <div>
                    <p className="text-sm font-medium">Produk Unggulan</p>
                    <p className="text-xs text-on-surface-variant">Tampilkan di halaman utama</p>
                  </div>
                  <div className={`relative h-6 w-11 cursor-pointer rounded-full transition-colors ${form.featured ? "bg-primary" : "bg-surface-container"}`} onClick={() => updateField("featured", !form.featured)}>
                    <div className={`absolute top-0.5 h-5 w-5 rounded-full bg-surface shadow transition-transform ${form.featured ? "translate-x-[22px]" : "translate-x-0.5"}`} />
                  </div>
                </label>
                <div>
                  <label className="mb-1.5 block text-sm font-medium">Tag</label>
                  <div className="flex gap-2">
                    <Input placeholder="Tambah tag..." value={tagInput} onChange={(e) => setTagInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addTag())} />
                    <Button type="button" variant="secondary" size="icon" onClick={addTag}><Icon name="add" size={16} /></Button>
                  </div>
                  {form.tags.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {form.tags.map((tag) => (
                        <span key={tag} className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                          {tag}
                          <button type="button" onClick={() => removeTag(tag)} className="hover:text-destructive"><Icon name="close" size={12} /></button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Salinan error di dekat tombol Simpan: pesan validasi lama hanya
              tampil di atas laman panjang sehingga klik "Simpan" terasa tak
              merespons. Dengan ini error selalu terlihat di dekat aksi. */}
          {error && (
            <p aria-live="assertive" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</p>
          )}
          <div className="flex gap-3">
            <Button type="submit" className="flex-1" disabled={saving}>{saving ? "Menyimpan..." : "Simpan Perubahan"}</Button>
            <Link href="/admin/products" className="flex-1"><Button variant="secondary" className="w-full" type="button">Batal</Button></Link>
          </div>
        </div>
      </form>'''

new = r'''        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
              <Card>
                <CardHeader><CardTitle className="text-lg">Informasi Produk</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <Input label="Nama Produk" value={form.name} onChange={(e) => updateField("name", e.target.value)} required />
                  <Input label="Slug" value={form.slug} onChange={(e) => updateField("slug", e.target.value)} />
                  <OdooCategorySelect
                    label="Kategori"
                    value={form.category || null}
                    onChange={(v) => updateField("category", v ?? "")}
                    required
                  />
                  <div>
                    <label className="mb-1.5 block text-sm font-medium">Deskripsi Singkat</label>
                    <MarkdownEditor value={form.shortDescription} onChange={(v) => updateField("shortDescription", v)} placeholder="Ringkasan singkat produk…" />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-medium">Deskripsi Lengkap</label>
                    <MarkdownEditor value={form.description} onChange={(v) => updateField("description", v)} placeholder="Detail, keunggulan, isi paket…" height="min-h-[200px]" />
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
              <Card>
                <CardHeader><CardTitle className="text-lg">Gambar Produk</CardTitle></CardHeader>
                <CardContent>
                  <ImageUploader value={images} onChange={setImages} disabled={saving} folder="products" />
                </CardContent>
              </Card>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
              <Card>
                <CardHeader><CardTitle className="text-lg">Harga & Stok</CardTitle></CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Input label="Harga Dasar (Rp)" type="number" value={form.basePrice} onChange={(e) => updateField("basePrice", e.target.value)} required />
                    <Input label="Harga Diskon (Rp)" type="number" value={form.discountPrice} onChange={(e) => updateField("discountPrice", e.target.value)} />
                    <Input label="SKU" value={form.sku} onChange={(e) => updateField("sku", e.target.value)} required />
                    <Input label="Berat (gram)" type="number" value={form.weight} onChange={(e) => updateField("weight", e.target.value)} required />
                    <Input label="Stok" type="number" value={form.stock} onChange={(e) => updateField("stock", e.target.value)} required />
                  </div>
                  <div className="mt-4">
                    <p className="mb-2 text-sm font-medium">Dimensi Paket (cm)</p>
                    <div className="grid grid-cols-3 gap-3">
                      <Input label="Panjang" type="number" value={form.length} onChange={(e) => updateField("length", e.target.value)} required />
                      <Input label="Lebar" type="number" value={form.width} onChange={(e) => updateField("width", e.target.value)} required />
                      <Input label="Tinggi" type="number" value={form.height} onChange={(e) => updateField("height", e.target.value)} required />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
              <Card>
                <CardHeader className="flex flex-row items-start justify-between space-y-0">
                  <div>
                    <CardTitle className="text-lg">Varian Produk</CardTitle>
                    <p className="text-sm text-on-surface-variant">Opsional — untuk produk dengan beberapa pilihan (ukuran, warna, kemasan).</p>
                  </div>
                  <Button type="button" variant="secondary" size="sm" onClick={addVariant} disabled={saving}>
                    <Icon name="add" size={16} className="mr-1" /> Tambah Varian
                  </Button>
                </CardHeader>
                <CardContent className="space-y-3">
                  {variants.length === 0 ? (
                    <div className="rounded-lg border border-dashed p-6 text-center">
                      <Icon name="inventory_2" size={32} className="mx-auto text-on-surface-variant/70" />
                      <p className="mt-2 text-sm text-on-surface-variant">Belum ada varian. Produk akan dijual dalam satu versi saja.</p>
                    </div>
                  ) : (
                    variants.map((row, index) => {
                      const rowError = variantErrors[row.id];
                      const modifier = row.priceModifier.trim() ? Number(row.priceModifier) : 0;
                      const finalPrice = hasValidBasePrice && Number.isFinite(modifier) ? basePriceNumber + modifier : null;
                      return (
                        <div key={row.id} className={`rounded-lg border p-3 ${rowError ? "border-destructive" : "border-input"}`}>
                          <div className="mb-2 flex items-center justify-between">
                            <p className="text-sm font-medium">Varian {index + 1}</p>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="text-destructive hover:text-destructive"
                              onClick={() => removeVariant(row.id)}
                              disabled={saving}
                              title="Hapus varian"
                            >
                              <Icon name="delete" size={16} />
                            </Button>
                          </div>
                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                            <Input label="Nama Varian" placeholder="Contoh: Ukuran L" value={row.name} onChange={(e) => updateVariant(row.id, "name", e.target.value)} disabled={saving} />
                            <Input label="SKU Varian" placeholder="JF-HID-NFT6-L" value={row.sku} onChange={(e) => updateVariant(row.id, "sku", e.target.value)} disabled={saving} />
                            <Input label="Selisih Harga (Rp)" type="number" placeholder="0" value={row.priceModifier} onChange={(e) => updateVariant(row.id, "priceModifier", e.target.value)} disabled={saving} />
                            <Input label="Stok" type="number" placeholder="0" value={row.stock} onChange={(e) => updateVariant(row.id, "stock", e.target.value)} disabled={saving} />
                          </div>
                          <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
                            <p className="text-xs text-muted-foreground">Selisih harga menambah/mengurangi harga dasar varian. Kosongkan = 0.</p>
                            {finalPrice !== null && (
                              <p className="text-xs font-medium text-on-surface-variant">Harga akhir: {formatPrice(finalPrice)}</p>
                            )}
                          </div>
                          {rowError && <p className="mt-1 text-xs text-destructive">{rowError}</p>}
                        </div>
                      );
                    })
                  )}
                </CardContent>
              </Card>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
              <Card>
                <CardHeader><CardTitle className="text-lg">Pengaturan</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <label className="flex cursor-pointer items-center justify-between rounded-lg border p-3">
                    <div>
                      <p className="text-sm font-medium">Produk Unggulan</p>
                      <p className="text-xs text-on-surface-variant">Tampilkan di halaman utama</p>
                    </div>
                    <div className={`relative h-6 w-11 cursor-pointer rounded-full transition-colors ${form.featured ? "bg-primary" : "bg-surface-container"}`} onClick={() => updateField("featured", !form.featured)}>
                      <div className={`absolute top-0.5 h-5 w-5 rounded-full bg-surface shadow transition-transform ${form.featured ? "translate-x-[22px]" : "translate-x-0.5"}`} />
                    </div>
                  </label>
                  <div>
                    <label className="mb-1.5 block text-sm font-medium">Tag</label>
                    <div className="flex gap-2">
                      <Input placeholder="Tambah tag..." value={tagInput} onChange={(e) => setTagInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addTag())} />
                      <Button type="button" variant="secondary" size="icon" onClick={addTag}><Icon name="add" size={16} /></Button>
                    </div>
                    {form.tags.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {form.tags.map((tag) => (
                          <span key={tag} className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                            {tag}
                            <button type="button" onClick={() => removeTag(tag)} className="hover:text-destructive"><Icon name="close" size={12} /></button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {error && (
              <p aria-live="assertive" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</p>
            )}
            <div className="flex gap-3">
              <Button type="submit" className="flex-1" disabled={saving}>{saving ? "Menyimpan..." : "Simpan Perubahan"}</Button>
              <Link href="/admin/products" className="flex-1"><Button variant="secondary" className="w-full" type="button">Batal</Button></Link>
            </div>
          </div>

          <aside className="space-y-6 lg:sticky lg:top-20 lg:self-start">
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
                  <div className="mt-1 flex flex-wrap items-baseline gap-2">
                    {form.discountPrice && Number(form.discountPrice) > 0 ? (
                      <>
                        <span className="text-lg font-bold text-primary">{formatPrice(Number(form.discountPrice))}</span>
                        <span className="text-sm text-on-surface-variant line-through">{formatPrice(Number(form.basePrice) || 0)}</span>
                      </>
                    ) : (
                      <span className="text-lg font-bold text-primary">{formatPrice(Number(form.basePrice) || 0)}</span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-on-surface-variant">SKU: {form.sku || "-"} · Stok: {form.stock || "0"}</p>
                  {variants.length > 0 && <p className="mt-1 text-xs text-on-surface-variant">{variants.length} varian</p>}
                </div>
                {form.shortDescription && (
                  <div className="rounded-lg bg-surface-container-low p-3 text-sm text-on-surface-variant whitespace-pre-line">
                    {form.shortDescription}
                  </div>
                )}
                {form.description && (
                  <div>
                    <p className="mb-1 text-xs font-medium text-on-surface">Deskripsi</p>
                    <div className="max-h-48 overflow-y-auto rounded-lg border border-outline-variant/40 p-3 text-sm text-on-surface-variant whitespace-pre-line">
                      {form.description}
                    </div>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-2 text-xs text-on-surface-variant">
                  <div className="rounded-lg bg-surface-container-low p-2"><span className="block text-on-surface-variant/70">Berat</span><span className="font-medium text-on-surface">{form.weight ? `${form.weight} g` : "-"}</span></div>
                  <div className="rounded-lg bg-surface-container-low p-2"><span className="block text-on-surface-variant/70">Dimensi</span><span className="font-medium text-on-surface">{form.length || form.width || form.height ? `${form.length||"-"}×${form.width||"-"}×${form.height||"-"} cm` : "-"}</span></div>
                </div>
                {form.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {form.tags.map((tag) => (
                      <span key={tag} className="rounded-full bg-surface-container px-2.5 py-0.5 text-xs text-on-surface-variant">{tag}</span>
                    ))}
                  </div>
                )}
                <p className="text-[11px] text-on-surface-variant/70">Preview isi form (tampilan setelah disimpan).</p>
              </CardContent>
            </Card>
          </aside>
        </form>'''

if old not in text:
    print('NOT FOUND')
    exit(1)
text = text.replace(old, new)
path.write_text(text, encoding='utf-8')
print('ok')
