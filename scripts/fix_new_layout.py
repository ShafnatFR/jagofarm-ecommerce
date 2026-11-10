from pathlib import Path

path = Path(r'C:\Users\shafnats\Development\jagofarm-ecommerce\src\app\admin\products\new\page.tsx')
text = path.read_text(encoding='utf-8')

old = r'''      <form id="product-form" onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-4">
          <motion.div id="info-produk" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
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

          <motion.div id="spesifikasi" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Spesifikasi</CardTitle>
                <p className="text-sm text-on-surface-variant">Atribut fisik produk untuk perhitungan ongkir dan detail listing.</p>
              </CardHeader>
              <CardContent className="space-y-4">
                <Input label="Berat (gram) *" type="number" inputMode="numeric" placeholder="1000" value={form.weight} onChange={(e) => updateField("weight", e.target.value)} required />
                <div>
                  <p className="mb-2 text-sm font-medium">Dimensi Paket (cm) *</p>
                  <div className="grid grid-cols-3 gap-3">
                    <Input label="Panjang" type="number" inputMode="numeric" placeholder="30" value={form.length} onChange={(e) => updateField("length", e.target.value)} required />
                    <Input label="Lebar" type="number" inputMode="numeric" placeholder="20" value={form.width} onChange={(e) => updateField("width", e.target.value)} required />
                    <Input label="Tinggi" type="number" inputMode="numeric" placeholder="10" value={form.height} onChange={(e) => updateField("height", e.target.value)} required />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div id="deskripsi" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }}>
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Deskripsi</CardTitle>
                <p className="text-sm text-on-surface-variant">Jelaskan keunggulan, detail, dan informasi penting produk.</p>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-sm font-medium">Deskripsi Singkat</label>
                  <MarkdownEditor value={form.shortDescription} onChange={(v) => updateField("shortDescription", v)} placeholder="Ringkasan singkat produk…" />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium">Deskripsi Lengkap</label>
                  <MarkdownEditor value={form.description} onChange={(v) => updateField("description", v)} placeholder="Detail, keunggulan, isi paket…" height="min-h-[220px]" />
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div id="penjualan" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <Card>
              <CardHeader><CardTitle className="text-lg">Informasi Penjualan</CardTitle></CardHeader>
              <CardContent className="space-y-5">
                {!hasVariants && (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Input label="Harga Dasar (Rp) *" type="number" inputMode="numeric" placeholder="50000" value={form.basePrice} onChange={(e) => updateField("basePrice", e.target.value)} required />
                    <Input label="Harga Diskon (Rp)" type="number" inputMode="numeric" placeholder="opsional" value={form.discountPrice} onChange={(e) => updateField("discountPrice", e.target.value)} />
                    <Input label="Stok Awal *" type="number" inputMode="numeric" placeholder="100" value={form.stock} onChange={(e) => updateField("stock", e.target.value)} required />
                  </div>
                )}

                <label className="flex cursor-pointer items-center justify-between rounded-lg border border-input p-3">
                  <div>
                    <p className="text-sm font-medium">Aktifkan Variasi</p>
                    <p className="text-xs text-on-surface-variant">Untuk ukuran/warna/kemasan (kombinasi otomatis)</p>
                  </div>
                  <div role="switch" tabIndex={0} aria-checked={hasVariants} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setHasVariants(v => !v); } }} onClick={() => setHasVariants(v => !v)} className={`relative h-6 w-11 cursor-pointer rounded-full transition-colors ${hasVariants ? "bg-primary" : "bg-surface-container"}`}>
                    <div className={`absolute top-0.5 h-5 w-5 rounded-full bg-surface shadow transition-transform ${hasVariants ? "translate-x-[22px]" : "translate-x-0.5"}`} />
                  </div>
                </label>

                {hasVariants && (
                  <div className="space-y-4 rounded-xl border border-primary/20 bg-primary/[0.03] p-4">
                    {optionGroups.map((group, gi) => (
                      <div key={gi} className="rounded-lg border border-input bg-surface p-3">
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <Input label={`Grup Variasi ${gi + 1}`} placeholder="Ukuran / Warna / Kemasan" value={group.name} onChange={(e) => updateGroupName(gi, e.target.value)} />
                          <Button type="button" variant="ghost" size="icon" className="mt-5 shrink-0 text-destructive" onClick={() => removeOptionGroup(gi)} disabled={optionGroups.length <= 1} title="Hapus grup">
                            <Icon name="close" size={16} />
                          </Button>
                        </div>
                        <p className="mb-1.5 text-xs font-medium text-on-surface-variant">Pilihan / Opsi</p>
                        <div className="space-y-2">
                          {group.options.map((opt, oi) => (
                            <div key={oi} className="flex items-center gap-2">
                              <div className="flex-1">
                                <Input placeholder={`Opsi ${oi + 1} (contoh: Merah, XL)`} value={opt.value} onChange={(e) => updateOptionValue(gi, oi, e.target.value)} />
                              </div>
                              <Button type="button" variant="ghost" size="icon" className="text-destructive" onClick={() => removeOption(gi, oi)} disabled={group.options.length <= 1} title="Hapus opsi">
                                <Icon name="remove" size={16} />
                              </Button>
                            </div>
                          ))}
                        </div>
                        <Button type="button" variant="secondary" size="sm" className="mt-2" onClick={() => addOption(gi)}>
                          <Icon name="add" size={14} className="mr-1" />Tambah Opsi
                        </Button>
                      </div>
                    ))}
                    <div className="flex flex-wrap gap-2">
                      <Button type="button" variant="secondary" size="sm" onClick={addOptionGroup} disabled={optionGroups.length >= 2}>
                        <Icon name="add" size={14} className="mr-1" />Tambah Grup Variasi
                      </Button>
                      <span className="self-center text-xs text-on-surface-variant">Maks. 2 grup (kombinasi otomatis)</span>
                    </div>

                    {expectedComboCount > 0 && (
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-sm font-medium">Tabel Varian ({combinations.length} kombinasi)</p>
                            <p className="text-xs text-on-surface-variant">Atur harga, stok, dan SKU per kombinasi</p>
                          </div>
                          <Button type="button" variant="secondary" size="sm" onClick={applyPriceStockToAll}>
                            Terapkan ke Semua
                          </Button>
                        </div>
                        <div className="grid grid-cols-1 gap-2 rounded-lg border border-input bg-surface p-3 sm:grid-cols-3">
                          <Input label="Harga Default (Rp)" type="number" inputMode="numeric" placeholder="50000" value={defaultVariantPrice} onChange={(e) => setDefaultVariantPrice(e.target.value)} />
                          <Input label="Stok Default" type="number" inputMode="numeric" placeholder="10" value={defaultVariantStock} onChange={(e) => setDefaultVariantStock(e.target.value)} />
                          <div className="flex items-end">
                            <p className="text-xs text-on-surface-variant">Isi lalu klik "Terapkan ke Semua"</p>
                          </div>
                        </div>
                        <div className="overflow-x-auto rounded-lg border border-input">
                          <table className="min-w-full text-sm">
                            <thead className="bg-surface-container-low text-left text-xs text-on-surface-variant">
                              <tr>
                                <th className="px-3 py-2 font-medium">Varian</th>
                                <th className="px-3 py-2 font-medium">Harga (Rp)</th>
                                <th className="px-3 py-2 font-medium">Stok</th>
                                <th className="px-3 py-2 font-medium">SKU</th>
                              </tr>
                            </thead>
                            <tbody>
                              {combinations.map((c) => (
                                <tr key={c.key} className="border-t border-input">
                                  <td className="px-3 py-2 font-medium">{c.label}</td>
                                  <td className="px-2 py-1.5"><input type="number" inputMode="numeric" className="w-28 rounded-md border border-input bg-surface px-2 py-1.5 text-sm" value={c.price} onChange={(e) => updateCombination(c.key, "price", e.target.value)} placeholder="0" /></td>
                                  <td className="px-2 py-1.5"><input type="number" inputMode="numeric" className="w-20 rounded-md border border-input bg-surface px-2 py-1.5 text-sm" value={c.stock} onChange={(e) => updateCombination(c.key, "stock", e.target.value)} placeholder="0" /></td>
                                  <td className="px-2 py-1.5"><input type="text" className="w-36 rounded-md border border-input bg-surface px-2 py-1.5 text-sm" value={c.sku} onChange={(e) => updateCombination(c.key, "sku", e.target.value)} placeholder="otomatis" /></td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                        {formatPriceRange(combinations) && (
                          <div className="rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm">
                            <span className="text-on-surface-variant">Rentang harga: </span>
                            <strong className="text-primary">{formatPriceRange(combinations)}</strong>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>

          <motion.div id="pengiriman" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
            <Card>
              <CardHeader><CardTitle className="text-lg">Pengiriman</CardTitle></CardHeader>
              <CardContent className="space-y-2 text-sm text-on-surface-variant">
                <p>Data pengiriman mengikuti spesifikasi produk:</p>
                <ul className="list-disc space-y-1 pl-5">
                  <li>Berat: <span className="font-medium text-on-surface">{form.weight ? `${form.weight} g` : "-"}</span></li>
                  <li>Dimensi: <span className="font-medium text-on-surface">{form.length || form.width || form.height ? `${form.length || "-"} × ${form.width || "-"} × ${form.height || "-"} cm` : "-"}</span></li>
                </ul>
                <p className="text-xs">Ubah di bagian Spesifikasi untuk perhitungan ongkir.</p>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div id="lainnya" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18 }}>
            <Card>
              <CardHeader><CardTitle className="text-lg">Lainnya</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <label className="flex cursor-pointer items-center justify-between rounded-lg border border-input p-3">
                  <div>
                    <p className="text-sm font-medium">Produk Unggulan</p>
                    <p className="text-xs text-on-surface-variant">Tampilkan di halaman utama toko</p>
                  </div>
                  <div role="switch" tabIndex={0} aria-checked={form.featured} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); updateField("featured", !form.featured); } }} onClick={() => updateField("featured", !form.featured)} className={`relative h-6 w-11 cursor-pointer rounded-full transition-colors ${form.featured ? "bg-primary" : "bg-surface-container"}`}>
                    <div className={`absolute top-0.5 h-5 w-5 rounded-full bg-surface shadow transition-transform ${form.featured ? "translate-x-[22px]" : "translate-x-0.5"}`} />
                  </div>
                </label>
                <div>
                  <label className="mb-1.5 block text-sm font-medium">Tag Produk</label>
                  <div className="flex gap-2">
                    <Input placeholder="Tambah tag..." value={tagInput} onChange={(e) => setTagInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addTag())} />
                    <Button type="button" variant="secondary" size="icon" onClick={addTag}><Icon name="add" size={16} /></Button>
                  </div>
                  {form.tags.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {form.tags.map(tag => (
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

          {error && <p aria-live="assertive" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive xl:hidden">{error}</p>}
        </div>

        <aside className="space-y-4 xl:sticky xl:top-20 xl:self-start">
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
        </aside>
      </form>'''

new = r'''      <form id="product-form" onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4">
          <motion.div id="info-produk" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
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

          <motion.div id="spesifikasi" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Spesifikasi</CardTitle>
                <p className="text-sm text-on-surface-variant">Atribut fisik produk untuk perhitungan ongkir dan detail listing.</p>
              </CardHeader>
              <CardContent className="space-y-4">
                <Input label="Berat (gram) *" type="number" inputMode="numeric" placeholder="1000" value={form.weight} onChange={(e) => updateField("weight", e.target.value)} required />
                <div>
                  <p className="mb-2 text-sm font-medium">Dimensi Paket (cm) *</p>
                  <div className="grid grid-cols-3 gap-3">
                    <Input label="Panjang" type="number" inputMode="numeric" placeholder="30" value={form.length} onChange={(e) => updateField("length", e.target.value)} required />
                    <Input label="Lebar" type="number" inputMode="numeric" placeholder="20" value={form.width} onChange={(e) => updateField("width", e.target.value)} required />
                    <Input label="Tinggi" type="number" inputMode="numeric" placeholder="10" value={form.height} onChange={(e) => updateField("height", e.target.value)} required />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div id="deskripsi" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }}>
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Deskripsi</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-sm font-medium">Deskripsi Singkat</label>
                  <MarkdownEditor value={form.shortDescription} onChange={(v) => updateField("shortDescription", v)} placeholder="Ringkasan singkat produk…" />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium">Deskripsi Lengkap</label>
                  <MarkdownEditor value={form.description} onChange={(v) => updateField("description", v)} placeholder="Detail, keunggulan, isi paket…" height="min-h-[220px]" />
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div id="penjualan" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <Card>
              <CardHeader><CardTitle className="text-lg">Informasi Penjualan</CardTitle></CardHeader>
              <CardContent className="space-y-5">
                {!hasVariants && (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Input label="Harga Dasar (Rp) *" type="number" inputMode="numeric" placeholder="50000" value={form.basePrice} onChange={(e) => updateField("basePrice", e.target.value)} required />
                    <Input label="Harga Diskon (Rp)" type="number" inputMode="numeric" placeholder="opsional" value={form.discountPrice} onChange={(e) => updateField("discountPrice", e.target.value)} />
                    <Input label="Stok Awal *" type="number" inputMode="numeric" placeholder="100" value={form.stock} onChange={(e) => updateField("stock", e.target.value)} required />
                  </div>
                )}

                <label className="flex cursor-pointer items-center justify-between rounded-lg border border-input p-3">
                  <div>
                    <p className="text-sm font-medium">Aktifkan Variasi</p>
                    <p className="text-xs text-on-surface-variant">Untuk ukuran/warna/kemasan (kombinasi otomatis)</p>
                  </div>
                  <div role="switch" tabIndex={0} aria-checked={hasVariants} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setHasVariants(v => !v); } }} onClick={() => setHasVariants(v => !v)} className={`relative h-6 w-11 cursor-pointer rounded-full transition-colors ${hasVariants ? "bg-primary" : "bg-surface-container"}`}>
                    <div className={`absolute top-0.5 h-5 w-5 rounded-full bg-surface shadow transition-transform ${hasVariants ? "translate-x-[22px]" : "translate-x-0.5"}`} />
                  </div>
                </label>

                {hasVariants && (
                  <div className="space-y-4 rounded-xl border border-primary/20 bg-primary/[0.03] p-4">
                    {optionGroups.map((group, gi) => (
                      <div key={gi} className="rounded-lg border border-input bg-surface p-3">
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <Input label={`Grup Variasi ${gi + 1}`} placeholder="Ukuran / Warna / Kemasan" value={group.name} onChange={(e) => updateGroupName(gi, e.target.value)} />
                          <Button type="button" variant="ghost" size="icon" className="mt-5 shrink-0 text-destructive" onClick={() => removeOptionGroup(gi)} disabled={optionGroups.length <= 1} title="Hapus grup">
                            <Icon name="close" size={16} />
                          </Button>
                        </div>
                        <p className="mb-1.5 text-xs font-medium text-on-surface-variant">Pilihan / Opsi</p>
                        <div className="space-y-2">
                          {group.options.map((opt, oi) => (
                            <div key={oi} className="flex items-center gap-2">
                              <div className="flex-1">
                                <Input placeholder={`Opsi ${oi + 1} (contoh: Merah, XL)`} value={opt.value} onChange={(e) => updateOptionValue(gi, oi, e.target.value)} />
                              </div>
                              <Button type="button" variant="ghost" size="icon" className="text-destructive" onClick={() => removeOption(gi, oi)} disabled={group.options.length <= 1} title="Hapus opsi">
                                <Icon name="remove" size={16} />
                              </Button>
                            </div>
                          ))}
                        </div>
                        <Button type="button" variant="secondary" size="sm" className="mt-2" onClick={() => addOption(gi)}>
                          <Icon name="add" size={14} className="mr-1" />Tambah Opsi
                        </Button>
                      </div>
                    ))}
                    <div className="flex flex-wrap gap-2">
                      <Button type="button" variant="secondary" size="sm" onClick={addOptionGroup} disabled={optionGroups.length >= 2}>
                        <Icon name="add" size={14} className="mr-1" />Tambah Grup Variasi
                      </Button>
                      <span className="self-center text-xs text-on-surface-variant">Maks. 2 grup (kombinasi otomatis)</span>
                    </div>

                    {expectedComboCount > 0 && (
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-sm font-medium">Tabel Varian ({combinations.length} kombinasi)</p>
                            <p className="text-xs text-on-surface-variant">Atur harga, stok, dan SKU per kombinasi</p>
                          </div>
                          <Button type="button" variant="secondary" size="sm" onClick={applyPriceStockToAll}>
                            Terapkan ke Semua
                          </Button>
                        </div>
                        <div className="grid grid-cols-1 gap-2 rounded-lg border border-input bg-surface p-3 sm:grid-cols-3">
                          <Input label="Harga Default (Rp)" type="number" inputMode="numeric" placeholder="50000" value={defaultVariantPrice} onChange={(e) => setDefaultVariantPrice(e.target.value)} />
                          <Input label="Stok Default" type="number" inputMode="numeric" placeholder="10" value={defaultVariantStock} onChange={(e) => setDefaultVariantStock(e.target.value)} />
                          <div className="flex items-end">
                            <p className="text-xs text-on-surface-variant">Isi lalu klik "Terapkan ke Semua"</p>
                          </div>
                        </div>
                        <div className="overflow-x-auto rounded-lg border border-input">
                          <table className="min-w-full text-sm">
                            <thead className="bg-surface-container-low text-left text-xs text-on-surface-variant">
                              <tr>
                                <th className="px-3 py-2 font-medium">Varian</th>
                                <th className="px-3 py-2 font-medium">Harga (Rp)</th>
                                <th className="px-3 py-2 font-medium">Stok</th>
                                <th className="px-3 py-2 font-medium">SKU</th>
                              </tr>
                            </thead>
                            <tbody>
                              {combinations.map((c) => (
                                <tr key={c.key} className="border-t border-input">
                                  <td className="px-3 py-2 font-medium">{c.label}</td>
                                  <td className="px-2 py-1.5"><input type="number" inputMode="numeric" className="w-28 rounded-md border border-input bg-surface px-2 py-1.5 text-sm" value={c.price} onChange={(e) => updateCombination(c.key, "price", e.target.value)} placeholder="0" /></td>
                                  <td className="px-2 py-1.5"><input type="number" inputMode="numeric" className="w-20 rounded-md border border-input bg-surface px-2 py-1.5 text-sm" value={c.stock} onChange={(e) => updateCombination(c.key, "stock", e.target.value)} placeholder="0" /></td>
                                  <td className="px-2 py-1.5"><input type="text" className="w-36 rounded-md border border-input bg-surface px-2 py-1.5 text-sm" value={c.sku} onChange={(e) => updateCombination(c.key, "sku", e.target.value)} placeholder="otomatis" /></td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                        {formatPriceRange(combinations) && (
                          <div className="rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm">
                            <span className="text-on-surface-variant">Rentang harga: </span>
                            <strong className="text-primary">{formatPriceRange(combinations)}</strong>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>

          <motion.div id="pengiriman" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
            <Card>
              <CardHeader><CardTitle className="text-lg">Pengiriman</CardTitle></CardHeader>
              <CardContent className="space-y-2 text-sm text-on-surface-variant">
                <p>Data pengiriman mengikuti spesifikasi produk:</p>
                <ul className="list-disc space-y-1 pl-5">
                  <li>Berat: <span className="font-medium text-on-surface">{form.weight ? `${form.weight} g` : "-"}</span></li>
                  <li>Dimensi: <span className="font-medium text-on-surface">{form.length || form.width || form.height ? `${form.length || "-"} × ${form.width || "-"} × ${form.height || "-"} cm` : "-"}</span></li>
                </ul>
                <p className="text-xs">Ubah di bagian Spesifikasi untuk perhitungan ongkir.</p>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div id="lainnya" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18 }}>
            <Card>
              <CardHeader><CardTitle className="text-lg">Pengaturan</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <label className="flex cursor-pointer items-center justify-between rounded-lg border border-input p-3">
                  <div>
                    <p className="text-sm font-medium">Produk Unggulan</p>
                    <p className="text-xs text-on-surface-variant">Tampilkan di halaman utama toko</p>
                  </div>
                  <div role="switch" tabIndex={0} aria-checked={form.featured} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); updateField("featured", !form.featured); } }} onClick={() => updateField("featured", !form.featured)} className={`relative h-6 w-11 cursor-pointer rounded-full transition-colors ${form.featured ? "bg-primary" : "bg-surface-container"}`}>
                    <div className={`absolute top-0.5 h-5 w-5 rounded-full bg-surface shadow transition-transform ${form.featured ? "translate-x-[22px]" : "translate-x-0.5"}`} />
                  </div>
                </label>
                <div>
                  <label className="mb-1.5 block text-sm font-medium">Tag Produk</label>
                  <div className="flex gap-2">
                    <Input placeholder="Tambah tag..." value={tagInput} onChange={(e) => setTagInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addTag())} />
                    <Button type="button" variant="secondary" size="icon" onClick={addTag}><Icon name="add" size={16} /></Button>
                  </div>
                  {form.tags.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {form.tags.map(tag => (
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

          {error && <p aria-live="assertive" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive xl:hidden">{error}</p>}
        </div>

        <aside className="space-y-4 xl:sticky xl:top-20 xl:self-start">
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
        </aside>
      </form>'''

if old not in text:
    print('NOT FOUND')
    exit(1)
text = text.replace(old, new)

# also add gambar to sections nav and remove Lainnya label collision? add gambar section
old_sec = r'''  const sections = [
    { id: "info-produk", label: "Informasi Produk" },
    { id: "spesifikasi", label: "Spesifikasi" },
    { id: "deskripsi", label: "Deskripsi" },
    { id: "penjualan", label: "Informasi Penjualan" },
    { id: "pengiriman", label: "Pengiriman" },
    { id: "lainnya", label: "Lainnya" },
  ];'''
new_sec = r'''  const sections = [
    { id: "info-produk", label: "Informasi Produk" },
    { id: "gambar", label: "Gambar" },
    { id: "spesifikasi", label: "Spesifikasi" },
    { id: "deskripsi", label: "Deskripsi" },
    { id: "penjualan", label: "Penjualan" },
    { id: "pengiriman", label: "Pengiriman" },
    { id: "lainnya", label: "Pengaturan" },
  ];'''
if old_sec in text:
    text = text.replace(old_sec, new_sec)

path.write_text(text, encoding='utf-8')
print('new page ok')
