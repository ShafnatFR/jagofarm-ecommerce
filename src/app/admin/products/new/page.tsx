"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Icon } from "@/components/ui/icon";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ImageUploader } from "@/components/admin/image-uploader";
import { useToast } from "@/components/ui/use-toast";
import { slugify, formatPrice } from "@/lib/utils";
import Link from "next/link";
import { registerAdminAction } from "@/hooks/use-admin-shortcuts";
import { NumericKeypad } from "@/components/admin/numeric-keypad";
import { OdooCategorySelect } from "@/components/admin/odoo-category-select";
import { MarkdownEditor } from "@/components/admin/markdown-editor";
import { ClientErrorBoundary } from "@/components/admin/error-boundary";

// ======== TIPE DATA UNTUK VARIAN MULTI-DIMENSI ========

/** Grup opsi varian (dimensi). Contoh: "Ukuran", "Warna". */
interface OptionGroup {
  id: string;
  name: string;       // "Ukuran", "Warna", dll
  options: OptionValue[];
}

/** Nilai dalam satu grup. Contoh: "S", "M", "L", "XL". */
interface OptionValue {
  id: string;
  value: string;      // "Merah", "XL", dll
}

/** Kombinasi varian yang dihasilkan dari opsi. */
interface VariantCombination {
  id: string;
  name?: string;       // untuk internal use (auto-generated)
  sku: string;
  price: string;          // harga absolut
  discountPrice: string;  // diskon spesifik varian (opsional)
  stock: string;
  weight: string;
  /** Referensi ke opsi yang dipilih: [{groupId, optionId}, ...] */
  selectedOptions: { groupId: string; optionId: string; groupLabel: string; optionLabel: string }[];
  images: string[];       // gambar spesifik varian
}

// ======== HELPER FUNCTIONS ========

/**
 * Generate SKU dari nama produk.
 * 
 * Aturan:
 * - Ambil 3-4 kata pertama (maks 12 karakter total)
 * - Uppercase + dash separator
 * - Hapus karakter non-alphanumeric
 * - Contoh: "Kaos Polos Cotton Combed 30s" → "KAOS-POL-COT-COM"
 * Contoh: "Set Tambak Lengkap" → "SET-TAM-LEN"
 */
function generateProductSKU(productName: string): string {
  if (!productName.trim()) return "";
  
  // Split kata, filter kosong, ambil maks 4 kata
  const words = productName.trim()
    .replace(/[^a-zA-Z0-9\s]/g, "") // hapus karakter khusus
    .split(/\s+/)
    .filter(w => w.length > 0)
    .slice(0, 4);
  
  if (words.length === 0) return "";
  
  // Truncate setiap kata: kata pertama max 6, lainnya max 3
  const truncated = words.map((w, i) => 
    i === 0 ? w.substring(0, 6).toUpperCase() : w.substring(0, 3).toUpperCase()
  );
  
  return truncated.join("-");
}

/**
 * Generate SKU varian dari base SKU + opsi yang dipilih.
 * Contoh: base="KAOS-POL", ops=["S", "Merah"] → "KAOS-POL-S-MER"
 */
function generateVariantSKU(baseSKU: string, optionLabels: string[]): string {
  const prefix = baseSKU || "PROD";
  // Ambil 3 karakter pertama setiap opsi, uppercase, hapus spesial
  const suffix = optionLabels
    .map(opt => opt.replace(/[^a-zA-Z0-9]/g, "").substring(0, 3).toUpperCase())
    .join("-");
  return `${prefix}-${suffix}`;
}

let idSeq = 0;
function newId(prefix: string = "id"): string {
  idSeq += 1;
  return `${prefix}-${Date.now().toString(36)}-${idSeq}`;
}

function emptyOptionGroup(): OptionGroup {
  return { id: newId("og"), name: "", options: [] };
}

function emptyOptionValue(): OptionValue {
  return { id: newId("ov"), value: "" };
}

function emptyCombination(): VariantCombination {
  return {
    id: newId("vc"),
    sku: "",
    price: "",
    discountPrice: "",
    stock: "",
    weight: "",
    selectedOptions: [],
    images: [],
  };
}

/**
 * Generate semua kombinasi Cartesian dari opsi-opsi yang ada.
 * Contoh: Ukuran=[S,M] × Warna=[Merah,Hitam] → 4 kombinasi.
 */
function generateCombinations(groups: OptionGroup[], baseSKU: string = ""): VariantCombination[] {
  const activeGroups = groups.filter(g => g.name.trim() && g.options.length > 0);
  if (activeGroups.length === 0) return [];

  // Build cartesian product
  const result: VariantCombination[] = [];

  function build(index: number, current: VariantCombination["selectedOptions"]) {
    if (index === activeGroups.length) {
      // Generate nama & SKU otomatis dari kombinasi
      const labels = current.map(o => o.optionLabel);
      const name = labels.join(" / ");
      
      // Gunakan base SKU produk + opsi untuk generate SKU varian
      const sku = generateVariantSKU(baseSKU, labels);
      
      result.push({
        ...emptyCombination(),
        name, // untuk internal use
        sku,
        selectedOptions: current,
      });
      return;
    }

    const group = activeGroups[index];
    for (const opt of group.options) {
      if (!opt.value.trim()) continue;
      build(index + 1, [
        ...current,
        {
          groupId: group.id,
          optionId: opt.id,
          groupLabel: group.name.trim(),
          optionLabel: opt.value.trim(),
        },
      ]);
    }
  }

  build(0, []);
  return result;
}

/**
 * Format rentang harga dari kombinasi untuk pratinjau.
 */
function formatPriceRange(combinations: VariantCombination[]): string | null {
  const prices = combinations
    .map(c => c.price.trim() ? Number(c.price) : NaN)
    .filter(v => Number.isFinite(v) && v > 0);
  
  if (prices.length === 0) return null;
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  return min === max ? formatPrice(min) : `${formatPrice(min)} - ${formatPrice(max)}`;
}

/**
 * Validasi kombinasi varian.
 */
function validateCombinations(combinations: VariantCombination[], productSku: string): {
  errors: Record<string, string>;
  message: string;
} {
  const errors: Record<string, string> = {};
  const skuCounts = new Map<string, number>();
  
  combinations.forEach(c => {
    const sku = c.sku.trim().toUpperCase();
    if (sku) skuCounts.set(sku, (skuCounts.get(sku) ?? 0) + 1);
  });

  const productKey = productSku.trim().toUpperCase();
  let message = "";

  combinations.forEach((c, idx) => {
    const label = c.selectedOptions.length > 0 
      ? c.selectedOptions.map(o => o.optionLabel).join(" / ")
      : `Kombinasi #${idx + 1}`;
    
    const price = Number(c.price);
    const stock = Number(c.stock);
    const weight = Number(c.weight);
    const discount = Number(c.discountPrice);

    let msg = "";
    
    if (!c.sku.trim()) msg = `${label}: SKU wajib diisi.`;
    else if (c.sku.trim().length < 2) msg = `${label}: SKU minimal 2 karakter.`;
    else if (!c.price.trim() || !Number.isFinite(price) || price <= 0) msg = `${label}: harga wajib > 0.`;
    else if (c.stock.trim() && (!Number.isInteger(stock) || stock < 0)) msg = `${label}: stok tidak valid.`;
    else if (c.weight.trim() && (!Number.isInteger(weight) || weight <= 0)) msg = `${label}: berat tidak valid.`;
    else if (c.discountPrice.trim() && (!Number.isFinite(discount) || discount <= 0 || discount >= price)) msg = `${label}: diskon harus > 0 dan < harga.`;
    else if (c.sku.trim().toUpperCase() === productKey) msg = `${label}: SKU tidak boleh sama dengan produk.`;
    else if ((skuCounts.get(c.sku.trim().toUpperCase()) ?? 0) > 1) msg = `${label}: SKU duplikat (${c.sku}).`;

    if (msg) {
      errors[c.id] = msg;
      if (!message) message = msg;
    }
  });

  return { errors, message };
}

/**
 * Serialisasi kombinasi untuk dikirim ke API.
 */
function serializeCombinations(combinations: VariantCombination[]) {
  return combinations
    .filter(c => c.sku.trim() || c.price.trim())
    .map((c, index) => ({
      name: c.selectedOptions.map(o => o.optionLabel).join(" / ") || `Varian ${index + 1}`,
      sku: c.sku.trim(),
      price: c.price.trim() ? Number(c.price) : 0,
      discountPrice: c.discountPrice.trim() ? Number(c.discountPrice) : null,
      stock: c.stock.trim() ? Math.trunc(Number(c.stock)) : 0,
      weightGram: c.weight.trim() ? Math.trunc(Number(c.weight)) : null,
      isActive: true,
      sortOrder: index,
      optionCombination: c.selectedOptions.map(o => ({
        groupId: o.groupId,
        optionId: o.optionId,
      })),
      images: c.images.map((url, i) => ({
        url,
        sortOrder: i,
        isPrimary: i === 0,
      })),
    }));
}

/**
 * Ambil pesan error dari respons API.
 * Bila backend balas 400, `error` bisa berupa daftar field error (object),
 * mis. { basePrice: ["..."] } — gabungkan agar user melihat penyebab nyata,
 * bukan teks generik "Gagal menyimpan produk."
 */
function extractApiErrorMessage(data: unknown, fallback: string): string {
  if (data && typeof data === "object") {
    const err = (data as { error?: unknown }).error;
    if (typeof err === "string" && err) return err;
    if (err && typeof err === "object") {
      const parts: string[] = [];
      for (const [field, messages] of Object.entries(err as Record<string, unknown>)) {
        if (Array.isArray(messages) && messages.length > 0) {
          parts.push(`${field}: ${messages.join("; ")}`);
        }
      }
      if (parts.length > 0) return parts.join(" • ");
    }
  }
  return fallback;
}

// ======== KOMPONEN UTAMA ========

export default function NewProductPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [tagInput, setTagInput] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  /**
   * Tampilkan error VALIDASI/form agar benar-benar terlihat:
   * pesan merah lama ditampilkan hanya di bagian paling atas laman yang
   * panjang — saat user klik "Simpan" di bawah, terasa web "tidak merespon".
   * Sekarang: auto-scroll ke pesan error + salinan pesan tampil di dekat
   * tombol Simpan (lihat JSX kolom kanan).
   */
  const applyError = useCallback((msg: string) => {
    setError(msg);
    requestAnimationFrame(() => {
      document
        .getElementById("product-form-error")
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }, []);
  const [form, setForm] = useState({
    name: "", slug: "", category: "", description: "", shortDescription: "",
    basePrice: "", discountPrice: "", sku: "", weight: "", length: "", width: "", height: "", stock: "", featured: false, tags: [] as string[],
  });

  // State varian multi-dimensi
  const [hasVariants, setHasVariants] = useState(false);
  const [optionGroups, setOptionGroups] = useState<OptionGroup[]>([]);
  const [combinations, setCombinations] = useState<VariantCombination[]>([]);
  const [combinationErrors, setCombinationErrors] = useState<Record<string, string>>({});

  // Alt+S: submit form tambah produk (ditangani global via requestSubmit fallback).
  useEffect(() => {
    return registerAdminAction("page-save", () => {
      document.querySelector<HTMLFormElement>('form')?.requestSubmit();
    });
  }, []);

  const updateField = useCallback((field: string, value: string | boolean) => {
    setForm(prev => {
      const next = { ...prev, [field]: value };
      if (field === "name" && typeof value === "string") {
        next.slug = slugify(value);
        // Auto-generate SKU dari nama produk (hanya jika SKU masih kosong atau belum di-edit manual)
        if (!prev.sku || prev.sku === generateProductSKU(prev.name)) {
          next.sku = generateProductSKU(value);
        }
      }
      return next;
    });
  }, []);

  const addTag = () => {
    const tag = tagInput.trim();
    if (tag && !form.tags.includes(tag)) { setForm(p => ({ ...p, tags: [...p.tags, tag] })); setTagInput(""); }
  };
  const removeTag = (tag: string) => setForm(p => ({ ...p, tags: p.tags.filter(t => t !== tag) }));

  // ======== MANAJEMEN Opsi GRUP ========
  
  const addOptionGroup = () => {
    if (optionGroups.length >= 3) {
      setError("Maksimal 3 grup opsi varian (standar Shopify).");
      return;
    }
    setOptionGroups(prev => [...prev, emptyOptionGroup()]);
    setError("");
  };

  const removeOptionGroup = (groupId: string) => {
    setOptionGroups(prev => prev.filter(g => g.id !== groupId));
    // Regenerate kombinasi jika ada
    if (combinations.length > 0) {
      const remaining = optionGroups.filter(g => g.id !== groupId);
      setCombinations(generateCombinations(remaining));
    }
  };

  const updateOptionGroupName = (groupId: string, name: string) => {
    setOptionGroups(prev => prev.map(g => g.id === groupId ? { ...g, name } : g));
  };

  const addOptionValue = (groupId: string) => {
    setOptionGroups(prev => prev.map(g => 
      g.id === groupId ? { ...g, options: [...g.options, emptyOptionValue()] } : g
    ));
  };

  const removeOptionValue = (groupId: string, optionId: string) => {
    setOptionGroups(prev => prev.map(g =>
      g.id === groupId ? { ...g, options: g.options.filter(o => o.id !== optionId) } : g
    ));
  };

  const updateOptionValue = (groupId: string, optionId: string, value: string) => {
    setOptionGroups(prev => prev.map(g =>
      g.id === groupId 
        ? { ...g, options: g.options.map(o => o.id === optionId ? { ...o, value } : o) }
        : g
    ));
  };

  // ======== GENERATE KOMBINASI ========

  const handleGenerateCombinations = () => {
    // Validasi: minimal 1 grup dengan minimal 1 opsi
    const validGroups = optionGroups.filter(g => g.name.trim() && g.options.some(o => o.value.trim()));
    
    if (validGroups.length === 0) {
      setError("Tambahkan minimal 1 grup opsi dengan minimal 1 nilai.");
      return;
    }

    const newCombinations = generateCombinations(optionGroups, form.sku);
    
    if (newCombinations.length === 0) {
      setError("Tidak bisa membuat kombinasi. Pastikan setiap grup punya nilai.");
      return;
    }

    // Preservasi data existing jika mungkin (match by selectedOptions)
    const existingMap = new Map<string, VariantCombination>();
    combinations.forEach(c => {
      const key = c.selectedOptions.map(o => `${o.groupId}:${o.optionId}`).sort().join("|");
      existingMap.set(key, c);
    });

    const merged = newCombinations.map(nc => {
      const key = nc.selectedOptions.map(o => `${o.groupId}:${o.optionId}`).sort().join("|");
      const existing = existingMap.get(key);
      if (existing) {
        return { ...nc, sku: existing.sku, price: existing.price, discountPrice: existing.discountPrice, stock: existing.stock, weight: existing.weight, images: existing.images };
      }
      return nc;
    });

    setCombinations(merged);
    setCombinationErrors({});
    setError("");
  };

  // ======== MANAJEMEN KOMBINASI ========

  const updateCombination = (combId: string, field: keyof VariantCombination, value: string | string[]) => {
    setCombinations(prev => prev.map(c => 
      c.id === combId ? { ...c, [field]: value } : c
    ));
    setCombinationErrors(prev => {
      if (!(combId in prev)) return prev;
      const next = { ...prev };
      delete next[combId];
      return next;
    });
  };

  const removeCombination = (combId: string) => {
    setCombinations(prev => prev.filter(c => c.id !== combId));
    setCombinationErrors(prev => {
      if (!(combId in prev)) return prev;
      const next = { ...prev };
      delete next[combId];
      return next;
    });
  };

  // ======== SUBMIT ========

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const basePrice = Number(form.basePrice);
    const weightGram = Number(form.weight);
    const stock = Number(form.stock);
    const lengthCm = Number(form.length);
    const widthCm = Number(form.width);
    const heightCm = Number(form.height);

    if (!form.category) { applyError("Pilih kategori produk terlebih dahulu."); return; }
    if (!Number.isFinite(weightGram) || weightGram <= 0) { applyError("Berat produk wajib diisi dan harus lebih dari 0 gram."); return; }
    if (![lengthCm, widthCm, heightCm].every(v => Number.isFinite(v) && v > 0)) { applyError("Dimensi paket wajib diisi dalam cm."); return; }
    if (form.sku.trim().length < 2) { applyError("SKU wajib diisi minimal 2 karakter."); return; }

    if (hasVariants) {
      // Validasi opsi & kombinasi
      if (optionGroups.length === 0) { applyError("Tambahkan minimal 1 grup opsi varian."); return; }
      if (combinations.length === 0) { applyError("Generate kombinasi varian terlebih dahulu."); return; }
      
      const comboCheck = validateCombinations(combinations, form.sku);
      if (comboCheck.message) { setCombinationErrors(comboCheck.errors); applyError(comboCheck.message); return; }
      setCombinationErrors({});
    } else {
      if (!Number.isFinite(basePrice) || basePrice <= 0) { applyError("Harga dasar wajib diisi dan harus lebih dari 0."); return; }
      if (!Number.isFinite(stock) || stock < 0) { applyError("Stok wajib diisi dan tidak boleh negatif."); return; }
    }

    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        name: form.name.trim(),
        categoryId: form.category,
        description: form.description.trim() || undefined,
        shortDesc: form.shortDescription.trim() || undefined,
        basePrice: hasVariants 
          ? (combinations.length > 0 ? (Number(combinations[0].price) || 1) : 1)
          : basePrice,
        discountPrice: !hasVariants && Number(form.discountPrice) > 0 ? Number(form.discountPrice) : null,
        sku: form.sku.trim(),
        weightGram: Math.trunc(weightGram),
        lengthCm: Math.trunc(lengthCm),
        widthCm: Math.trunc(widthCm),
        heightCm: Math.trunc(heightCm),
        stock: hasVariants ? 0 : Math.trunc(stock),
        isActive: true,
        isFeatured: form.featured,
        tags: form.tags,
        hasVariants,
        images: images.map((url, index) => ({ url, sortOrder: index, isPrimary: index === 0 })),
      };

      // Tambahkan data varian multi-dimensi
      if (hasVariants) {
        payload.optionGroups = optionGroups
          .filter(g => g.name.trim())
          .map((g, gi) => ({
            name: g.name.trim(),
            sortOrder: gi,
            options: g.options
              .filter(o => o.value.trim())
              .map((opt, optIdx) => ({ value: opt.value.trim(), sortOrder: optIdx })),
          }));

        payload.variants = serializeCombinations(combinations);
      }

      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(extractApiErrorMessage(data, "Gagal menyimpan produk."));
      }

      toast({ title: "Produk dibuat", description: "Produk baru berhasil disimpan." });
      router.push("/admin/products");
    } catch (err) {
      applyError(err instanceof Error && err.message ? err.message : "Gagal menyimpan produk.");
    } finally {
      setSaving(false);
    }
  };

  // Hitung jumlah kombinasi yang akan di-generate (untuk preview)
  const expectedComboCount = useMemo(() => {
    const counts = optionGroups
      .map(g => g.options.filter(o => o.value.trim()).length)
      .filter(c => c > 0);
    if (counts.length === 0) return 0;
    return counts.reduce((a, b) => a * b, 1);
  }, [optionGroups]);

  const pricePreview = hasVariants
    ? formatPriceRange(combinations)
    : (form.basePrice ? formatPrice(Number(form.basePrice) || 0) : null);

  const previewPayload = useMemo(() => {
    const basePrice = Number(form.basePrice);
    const weightGram = Number(form.weight);
    const stock = Number(form.stock);
    const lengthCm = Number(form.length);
    const widthCm = Number(form.width);
    const heightCm = Number(form.height);
    const payload: Record<string, unknown> = {
      name: form.name.trim(),
      categoryId: form.category || null,
      description: form.description.trim() || null,
      shortDesc: form.shortDescription.trim() || null,
      basePrice: hasVariants ? (combinations.length > 0 ? (Number(combinations[0].price) || 0) : 0) : (Number.isFinite(basePrice) ? basePrice : 0),
      discountPrice: !hasVariants && Number(form.discountPrice) > 0 ? Number(form.discountPrice) : null,
      sku: form.sku.trim(),
      weightGram: Number.isFinite(weightGram) ? Math.trunc(weightGram) : null,
      lengthCm: Number.isFinite(lengthCm) ? Math.trunc(lengthCm) : null,
      widthCm: Number.isFinite(widthCm) ? Math.trunc(widthCm) : null,
      heightCm: Number.isFinite(heightCm) ? Math.trunc(heightCm) : null,
      stock: hasVariants ? 0 : (Number.isFinite(stock) ? Math.trunc(stock) : 0),
      isActive: true,
      isFeatured: form.featured,
      tags: form.tags,
      hasVariants,
      images: images.map((url, index) => ({ url, sortOrder: index, isPrimary: index === 0 })),
    };
    if (hasVariants) {
      payload.optionGroups = optionGroups
        .filter((g) => g.name.trim())
        .map((g, gi) => ({
          name: g.name.trim(),
          sortOrder: gi,
          options: g.options.filter((o) => o.value.trim()).map((opt, optIdx) => ({ value: opt.value.trim(), sortOrder: optIdx })),
        }));
      payload.variants = serializeCombinations(combinations);
    }
    return payload;
  }, [form, images, hasVariants, optionGroups, combinations]);

  const previewScrollRef = useRef<HTMLDivElement>(null);
  const previewRefs = {
    gambar: useRef<HTMLDivElement>(null),
    info: useRef<HTMLDivElement>(null),
    penjualan: useRef<HTMLDivElement>(null),
    spesifikasi: useRef<HTMLDivElement>(null),
    lainnya: useRef<HTMLDivElement>(null),
  };

  useEffect(() => {
    const sectionToPreview: Record<string, keyof typeof previewRefs> = {
      gambar: "gambar",
      "info-produk": "info",
      deskripsi: "info",
      penjualan: "penjualan",
      spesifikasi: "spesifikasi",
      pengiriman: "spesifikasi",
      lainnya: "lainnya",
    };
    const ids = Object.keys(sectionToPreview);
    const els = ids.map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    if (els.length === 0) return;
    let lastKey: string | null = null;
    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (!visible) return;
        const key = sectionToPreview[visible.target.id];
        if (!key || key === lastKey) return;
        lastKey = key;
        const container = previewScrollRef.current;
        const target = key ? previewRefs[key].current : null;
        if (container && target) {
          const top = target.offsetTop - container.offsetTop - 8;
          container.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
        }
      },
      { root: null, rootMargin: "-20% 0px -55% 0px", threshold: [0.1, 0.25, 0.5, 0.75, 1] }
    );
    els.forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  }, []);

  const sections = [
    { id: "gambar", label: "Gambar" },
    { id: "info-produk", label: "Informasi Produk" },
    { id: "spesifikasi", label: "Spesifikasi" },
    { id: "deskripsi", label: "Deskripsi" },
    { id: "penjualan", label: "Penjualan" },
    { id: "pengiriman", label: "Pengiriman" },
    { id: "lainnya", label: "Pengaturan" },
  ];

  return (
    <div className="space-y-4 pb-28">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Link href="/admin/products"><Button variant="ghost" size="icon"><Icon name="arrow_back" size={20} /></Button></Link>
          <div>
            <h1 className="text-2xl font-bold text-on-surface">Tambah Produk</h1>
            <p className="text-sm text-on-surface-variant">Lengkapi detail produk sebelum dipublikasikan</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/admin/products"><Button variant="secondary" type="button">Kembali</Button></Link>
          <Button type="submit" form="product-form" disabled={saving}>{saving ? "Menyimpan..." : "Simpan Produk"}</Button>
        </div>
      </div>

      <div className="sticky top-0 z-20 -mx-1 overflow-x-auto rounded-xl border border-outline-variant/60 bg-surface/95 px-2 py-2 backdrop-blur">
        <div className="flex min-w-max gap-1">
          {sections.map((s) => (
            <a key={s.id} href={`#${s.id}`} className="rounded-lg px-3 py-2 text-sm font-medium text-on-surface-variant hover:bg-surface-container hover:text-on-surface">
              {s.label}
            </a>
          ))}
        </div>
      </div>

      {error && (
        <p id="product-form-error" className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">{error}</p>
      )}

      <form id="product-form" onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-4">
          <motion.div id="gambar" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <Card>
              <CardHeader><CardTitle className="text-lg">Gambar Produk</CardTitle></CardHeader>
              <CardContent>
                <ImageUploader value={images} onChange={setImages} disabled={saving} folder="products" />
              </CardContent>
            </Card>
          </motion.div>

          <motion.div id="info-produk" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.03 }}>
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

          <motion.div id="spesifikasi" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Spesifikasi</CardTitle>
                <p className="text-sm text-on-surface-variant">Berat dan dimensi untuk perhitungan ongkir.</p>
              </CardHeader>
              <CardContent className="space-y-4">
                <Input label="Berat (gram) *" type="number" placeholder="2500" value={form.weight} onChange={(e) => updateField("weight", e.target.value)} required />
                <div>
                  <p className="mb-2 text-sm font-medium">Dimensi Paket (cm) *</p>
                  <div className="grid grid-cols-3 gap-3">
                    <Input label="Panjang" type="number" placeholder="30" value={form.length} onChange={(e) => updateField("length", e.target.value)} required />
                    <Input label="Lebar" type="number" placeholder="20" value={form.width} onChange={(e) => updateField("width", e.target.value)} required />
                    <Input label="Tinggi" type="number" placeholder="15" value={form.height} onChange={(e) => updateField("height", e.target.value)} required />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div id="deskripsi" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.06 }}>
            <Card>
              <CardHeader><CardTitle className="text-lg">Deskripsi</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-sm font-medium">Deskripsi Singkat</label>
                  <ClientErrorBoundary>
                    <MarkdownEditor value={form.shortDescription} onChange={(v) => updateField("shortDescription", v)} placeholder="Ringkasan singkat produk…" />
                  </ClientErrorBoundary>
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium">Deskripsi Lengkap</label>
                  <ClientErrorBoundary>
                    <MarkdownEditor value={form.description} onChange={(v) => updateField("description", v)} placeholder="Detail, keunggulan, isi paket…" height="min-h-[220px]" />
                  </ClientErrorBoundary>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div id="penjualan" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.09 }}>
            <Card>
              <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
                <div>
                  <CardTitle className="text-lg">Informasi Penjualan</CardTitle>
                  <p className="text-sm text-on-surface-variant">{hasVariants ? "Harga/stok per kombinasi varian." : "Harga dan stok produk."}</p>
                </div>
                <label className="flex shrink-0 cursor-pointer items-center gap-2.5 rounded-lg border border-input px-3 py-2">
                  <span className="text-xs font-medium text-on-surface">Aktifkan Variasi</span>
                  <div role="switch" tabIndex={0} aria-checked={hasVariants} aria-label="Aktifkan variasi" onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setHasVariants(v => !v); } }} onClick={() => setHasVariants(v => !v)} className={`relative h-6 w-11 cursor-pointer rounded-full transition-colors ${hasVariants ? "bg-primary" : "bg-surface-container"}`}>
                    <div className={`absolute top-0.5 h-5 w-5 rounded-full bg-surface shadow transition-transform ${hasVariants ? "translate-x-[22px]" : "translate-x-0.5"}`} />
                  </div>
                </label>
              </CardHeader>
              <CardContent className="space-y-4">
                {!hasVariants ? (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <Input label="Harga (Rp) *" type="number" placeholder="350000" value={form.basePrice} onChange={(e) => updateField("basePrice", e.target.value)} required />
                    <Input label="Harga Diskon (Rp)" type="number" placeholder="Opsional" value={form.discountPrice} onChange={(e) => updateField("discountPrice", e.target.value)} />
                    <Input label="Stok *" type="number" placeholder="20" value={form.stock} onChange={(e) => updateField("stock", e.target.value)} required />
                  </div>
                ) : (
                  <p className="rounded-lg bg-surface-container-low p-3 text-sm text-on-surface-variant">Atur opsi & kombinasi varian di bawah untuk harga/stok per varian.</p>
                )}
              </CardContent>
            </Card>
          </motion.div>

          {hasVariants && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }}>
              <Card>
                <CardHeader className="flex flex-row items-start justify-between space-y-0">
                  <div>
                    <CardTitle className="text-lg">Opsi & Kombinasi Varian</CardTitle>
                    <p className="text-sm text-on-surface-variant">Maks 3 grup opsi, lalu generate kombinasi.</p>
                  </div>
                  <Button type="button" variant="secondary" size="sm" onClick={addOptionGroup} disabled={saving || optionGroups.length >= 3}>
                    <Icon name="add" size={16} className="mr-1" />Tambah Grup
                  </Button>
                </CardHeader>
                <CardContent className="space-y-4">
                  {optionGroups.length === 0 ? (
                    <div className="rounded-lg border border-dashed p-6 text-center text-sm text-on-surface-variant">Belum ada grup opsi. Tambah grup (contoh: Ukuran, Warna).</div>
                  ) : optionGroups.map((group, gIdx) => (
                    <div key={group.id} className="rounded-lg border border-input p-4">
                      <div className="mb-3 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">{gIdx + 1}</span>
                          <Input label="" placeholder="Nama opsi (Ukuran/Warna)" value={group.name} onChange={(e) => updateOptionGroupName(group.id, e.target.value)} disabled={saving} className="max-w-[220px]" />
                        </div>
                        <Button type="button" variant="ghost" size="sm" className="text-destructive" onClick={() => removeOptionGroup(group.id)} disabled={saving}><Icon name="delete" size={16} /></Button>
                      </div>
                      <div className="ml-1 space-y-2 sm:ml-9">
                        <div className="flex flex-wrap gap-2">
                          {group.options.map(opt => (
                            <div key={opt.id} className="flex items-center gap-1.5 rounded-full border border-input bg-background px-3 py-1.5">
                              <input type="text" value={opt.value} onChange={(e) => updateOptionValue(group.id, opt.id, e.target.value)} disabled={saving} className="w-20 border-0 bg-transparent text-sm focus:outline-none" placeholder="Nilai" />
                              <button type="button" onClick={() => removeOptionValue(group.id, opt.id)} disabled={saving} className="text-muted-foreground hover:text-destructive"><Icon name="close" size={14} /></button>
                            </div>
                          ))}
                        </div>
                        <Button type="button" variant="secondary" size="sm" onClick={() => addOptionValue(group.id)} disabled={saving}><Icon name="add" size={14} className="mr-1" />Tambah Nilai</Button>
                      </div>
                    </div>
                  ))}

                  {expectedComboCount > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-primary/5 p-3">
                      <p className="text-sm text-on-surface-variant">Akan menghasilkan <strong className="text-primary">{expectedComboCount}</strong> kombinasi.</p>
                      <Button type="button" onClick={handleGenerateCombinations} disabled={saving} className="gap-2"><Icon name="auto_awesome" size={18} />Generate Kombinasi</Button>
                    </div>
                  )}

                  {combinations.length > 0 && (
                    <div className="space-y-3 border-t border-outline-variant/60 pt-4">
                      <p className="text-sm font-medium text-on-surface">Kombinasi Varian ({combinations.length})</p>
                      {combinations.map((comb) => {
                        const err = combinationErrors[comb.id];
                        return (
                          <div key={comb.id} className={`rounded-lg border p-3 ${err ? "border-destructive" : "border-input"}`}>
                            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap gap-1.5">
                                {comb.selectedOptions.map(so => (
                                  <span key={`${so.groupId}:${so.optionId}`} className="inline-flex rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                                    <span className="mr-1 text-on-surface-variant/70">{so.groupLabel}:</span>{so.optionLabel}
                                  </span>
                                ))}
                              </div>
                              <Button type="button" variant="ghost" size="sm" className="text-destructive" onClick={() => removeCombination(comb.id)} disabled={saving}><Icon name="delete" size={16} /></Button>
                            </div>
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                              <div className="flex items-end gap-1.5">
                                <div className="flex-1"><Input label="SKU Varian" value={comb.sku} onChange={(e) => updateCombination(comb.id, "sku", e.target.value)} disabled={saving} /></div>
                                <Button type="button" variant="ghost" size="sm" onClick={() => { const labels = comb.selectedOptions.map(o => o.optionLabel); const s = generateVariantSKU(form.sku, labels); if (s) updateCombination(comb.id, "sku", s); }} disabled={saving || !form.sku.trim()} className="mb-0.5"><Icon name="auto_awesome" size={14} /></Button>
                              </div>
                              <Input label="Harga (Rp)" type="number" value={comb.price} onChange={(e) => updateCombination(comb.id, "price", e.target.value)} disabled={saving} />
                              <Input label="Diskon (Rp)" type="number" placeholder="Opsional" value={comb.discountPrice} onChange={(e) => updateCombination(comb.id, "discountPrice", e.target.value)} disabled={saving} />
                              <Input label="Stok" type="number" value={comb.stock} onChange={(e) => updateCombination(comb.id, "stock", e.target.value)} disabled={saving} />
                              <Input label="Berat (g)" type="number" placeholder="Ikut produk" value={comb.weight} onChange={(e) => updateCombination(comb.id, "weight", e.target.value)} disabled={saving} />
                              <div className="sm:col-span-2 lg:col-span-3">
                                <label className="mb-1.5 block text-xs font-medium text-on-surface-variant">Gambar Varian</label>
                                <ImageUploader value={comb.images} onChange={(urls) => updateCombination(comb.id, "images", urls)} disabled={saving} folder="variants" max={5} />
                              </div>
                            </div>
                            {err && <p className="mt-1 text-xs text-destructive">{err}</p>}
                          </div>
                        );
                      })}
                      {formatPriceRange(combinations) && (
                        <div className="rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm">
                          <span className="text-on-surface-variant">Rentang harga: </span>
                          <strong className="text-primary">{formatPriceRange(combinations)}</strong>
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          )}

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

        <aside className="min-w-0 space-y-4 xl:sticky xl:top-20 xl:self-start">
          <Card className="overflow-hidden">
            <CardContent ref={previewScrollRef} className="max-h-[70vh] overflow-y-auto scroll-smooth p-0">
              <div className="sticky top-0 z-10 border-b border-outline-variant/40 bg-surface/95 px-5 py-3 backdrop-blur">
                <CardTitle className="text-base">Preview Produk</CardTitle>
                <p className="text-xs text-on-surface-variant">Tampilan real-time, ikut section aktif.</p>
              </div>
              <div className="space-y-4 p-5 pt-4">
              <div ref={previewRefs.gambar}>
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
                  <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
                    {images.slice(1, 5).map((url, i) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img key={i} src={url} alt="" className="h-14 w-14 shrink-0 rounded-lg border border-outline-variant/60 object-cover" />
                    ))}
                    {images.length > 5 && <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg border border-outline-variant/60 bg-surface-container-low text-xs text-on-surface-variant">+{images.length - 5}</span>}
                  </div>
                )}
              </div>
              <div ref={previewRefs.info} className="space-y-3">
                <div ref={previewRefs.penjualan}>
                  {form.featured && <span className="mb-2 inline-flex rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">Unggulan</span>}
                  <p className="text-base font-semibold leading-snug text-on-surface">{form.name || "Nama produk"}</p>
                  <p className="mt-1 text-lg font-bold text-primary">{pricePreview || "Rp0"}</p>
                  <p className="mt-1 text-xs text-on-surface-variant">SKU: {form.sku || "-"} · Stok: {hasVariants ? `${combinations.length} varian` : (form.stock || "-")}</p>
                </div>
                {form.shortDescription ? (
                  <p className="rounded-lg bg-surface-container-low p-3 text-sm text-on-surface-variant whitespace-pre-line">{form.shortDescription}</p>
                ) : null}
                {form.description ? (
                  <div>
                    <p className="mb-1 text-xs font-medium text-on-surface">Deskripsi</p>
                    <div className="max-h-48 overflow-y-auto rounded-lg border border-outline-variant/40 p-3 text-sm leading-relaxed text-on-surface-variant whitespace-pre-line">{form.description}</div>
                  </div>
                ) : null}
              </div>
              <div ref={previewRefs.spesifikasi} className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-lg bg-surface-container-low p-2"><span className="block text-on-surface-variant/70">Berat</span><span className="font-medium text-on-surface">{form.weight ? `${form.weight} g` : "-"}</span></div>
                <div className="rounded-lg bg-surface-container-low p-2"><span className="block text-on-surface-variant/70">Dimensi</span><span className="font-medium text-on-surface">{form.length || form.width || form.height ? `${form.length||"-"}×${form.width||"-"}×${form.height||"-"} cm` : "-"}</span></div>
              </div>
              <div ref={previewRefs.lainnya}>
                {form.tags.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {form.tags.map(tag => <span key={tag} className="rounded-full bg-surface-container px-2.5 py-0.5 text-xs text-on-surface-variant">{tag}</span>)}
                  </div>
                ) : (
                  <p className="text-xs text-on-surface-variant/60">Belum ada tag/pengaturan tambahan.</p>
                )}
              </div>
              </div>
            </CardContent>
          </Card>
        </aside>
      </form>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-outline-variant/60 bg-surface/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <p className="hidden text-xs text-on-surface-variant sm:block">Pastikan informasi wajib terisi sebelum simpan.</p>
          <div className="flex w-full items-center justify-end gap-2 sm:w-auto">
            <Link href="/admin/products"><Button variant="secondary" type="button">Batal</Button></Link>
            <Button type="submit" form="product-form" disabled={saving}>{saving ? "Menyimpan..." : "Simpan Produk"}</Button>
          </div>
        </div>
      </div>

      <NumericKeypad />
    </div>
  );
}
