import { supabase } from '@/lib/supabase';
import { computeProductEconomics } from '@/lib/productUtils';
import {
  CreateProductInput,
  ProductStorageMode,
  ProductTemplate,
  UpdateProductInput,
} from '@/types/product';

const LOCAL_STORAGE_KEY = 'radarai_product_catalog_v1';

interface DbProductRow {
  id: string;
  name: string;
  specs: string;
  price_per_pcs: number | string;
  hpp_bahan_baku: number | string;
  hpp_tinta_sablon: number | string;
  hpp_tenaga_kerja: number | string;
  hpp_kemasan: number | string;
  hpp_overhead: number | string;
  total_hpp_per_pcs: number | string;
  profit_per_pcs: number | string;
  margin_pct: number | string;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

let memoryProducts: ProductTemplate[] = [];

function mapDbRowToProduct(row: DbProductRow): ProductTemplate {
  const economics = computeProductEconomics({
    pricePerPcs: Number(row.price_per_pcs) || 0,
    hppBahanBaku: Number(row.hpp_bahan_baku) || 0,
    hppTintaSablon: Number(row.hpp_tinta_sablon) || 0,
    hppTenagaKerja: Number(row.hpp_tenaga_kerja) || 0,
    hppKemasan: Number(row.hpp_kemasan) || 0,
    hppOverhead: Number(row.hpp_overhead) || 0,
  });

  return {
    id: row.id,
    name: row.name,
    specs: row.specs || '',
    ...economics,
    notes: row.notes || undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function isMissingTableError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const errObj = error as { code?: unknown; message?: unknown };
  const code = typeof errObj.code === 'string' ? errObj.code : '';
  const msg = typeof errObj.message === 'string' ? errObj.message.toLowerCase() : '';
  return (
    code === 'PGRST205' ||
    code === '42P01' ||
    msg.includes('could not find the table') ||
    msg.includes('relation "public.products" does not exist') ||
    msg.includes('relation "products" does not exist')
  );
}

function normalizeLocalProduct(raw: unknown): ProductTemplate | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const id = typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim() : '';
  const name = typeof obj.name === 'string' && obj.name.trim() ? obj.name.trim() : '';
  if (!id || !name) return null;

  const economics = computeProductEconomics({
    pricePerPcs: Number(obj.pricePerPcs) || 0,
    hppBahanBaku: Number(obj.hppBahanBaku) || 0,
    hppTintaSablon: Number(obj.hppTintaSablon) || 0,
    hppTenagaKerja: Number(obj.hppTenagaKerja) || 0,
    hppKemasan: Number(obj.hppKemasan) || 0,
    hppOverhead: Number(obj.hppOverhead) || 0,
  });

  const fallbackIso = new Date().toISOString();
  return {
    id,
    name,
    specs: typeof obj.specs === 'string' ? obj.specs.trim() : '',
    ...economics,
    notes: typeof obj.notes === 'string' && obj.notes.trim() ? obj.notes.trim() : undefined,
    createdAt: typeof obj.createdAt === 'string' && obj.createdAt ? obj.createdAt : fallbackIso,
    updatedAt: typeof obj.updatedAt === 'string' && obj.updatedAt ? obj.updatedAt : fallbackIso,
  };
}

function readLocalProducts(): ProductTemplate[] {
  if (typeof window === 'undefined') {
    return [...memoryProducts];
  }
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw === null) {
      memoryProducts = [];
      return [];
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      memoryProducts = [];
      return [];
    }
    const validated = parsed
      .map(normalizeLocalProduct)
      .filter((item): item is ProductTemplate => item !== null);
    memoryProducts = validated;
    return [...validated];
  } catch {
    memoryProducts = [];
    return [];
  }
}

function writeLocalProducts(items: ProductTemplate[]): void {
  memoryProducts = [...items];
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

export interface ProductListResult {
  products: ProductTemplate[];
  storageMode: ProductStorageMode;
  error?: string;
}

export interface ProductMutationResult<T> {
  data: T;
  storageMode: ProductStorageMode;
}

function buildLocalProduct(
  input: CreateProductInput,
  nowIso: string
): ProductTemplate {
  const economics = computeProductEconomics(input);
  return {
    id: `prd-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    name: input.name.trim(),
    specs: (input.specs ?? '').trim(),
    ...economics,
    notes: input.notes?.trim() || undefined,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

function saveLocalProduct(created: ProductTemplate): ProductMutationResult<ProductTemplate> {
  const next = [created, ...readLocalProducts()].sort((a, b) =>
    a.name.localeCompare(b.name, 'id-ID')
  );
  writeLocalProducts(next);
  return { data: created, storageMode: 'local' };
}

export const productService = {
  async getProducts(): Promise<ProductListResult> {
    if (!supabase) {
      return { products: readLocalProducts(), storageMode: 'local' };
    }

    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('name', { ascending: true });

    if (error) {
      if (isMissingTableError(error)) {
        return { products: readLocalProducts(), storageMode: 'local' };
      }
      throw new Error(error.message || 'Gagal memuat katalog produk dari database.');
    }

    const mapped = ((data || []) as DbProductRow[]).map(mapDbRowToProduct);
    return { products: mapped, storageMode: 'supabase' };
  },

  async createProduct(input: CreateProductInput): Promise<ProductMutationResult<ProductTemplate>> {
    const nowIso = new Date().toISOString();
    const economics = computeProductEconomics(input);
    const cleanName = input.name.trim();
    if (!cleanName) {
      throw new Error('Nama produk wajib diisi.');
    }
    const cleanSpecs = (input.specs ?? '').trim();
    const cleanNotes = input.notes?.trim() || undefined;

    if (!supabase) {
      return saveLocalProduct(buildLocalProduct(input, nowIso));
    }

    const payload = {
      name: cleanName,
      specs: cleanSpecs,
      price_per_pcs: economics.pricePerPcs,
      hpp_bahan_baku: economics.hppBahanBaku,
      hpp_tinta_sablon: economics.hppTintaSablon,
      hpp_tenaga_kerja: economics.hppTenagaKerja,
      hpp_kemasan: economics.hppKemasan,
      hpp_overhead: economics.hppOverhead,
      total_hpp_per_pcs: economics.totalHppPerPcs,
      profit_per_pcs: economics.profitPerPcs,
      margin_pct: economics.marginPct,
      notes: cleanNotes ?? null,
    };

    const { data, error } = await supabase
      .from('products')
      .insert(payload)
      .select('*')
      .single();

    if (error) {
      if (isMissingTableError(error)) {
        return saveLocalProduct(buildLocalProduct(input, nowIso));
      }
      throw new Error(error.message || 'Gagal menyimpan produk ke katalog.');
    }

    if (!data) {
      throw new Error('Gagal menyimpan produk ke katalog.');
    }

    return {
      data: mapDbRowToProduct(data as DbProductRow),
      storageMode: 'supabase',
    };
  },

  async updateProduct(
    id: string,
    updates: UpdateProductInput
  ): Promise<ProductMutationResult<ProductTemplate | null>> {
    if (updates.name !== undefined && !updates.name.trim()) {
      throw new Error('Nama produk wajib diisi.');
    }
    const nowIso = new Date().toISOString();

    const applyLocalUpdate = (): ProductTemplate | null => {
      const list = readLocalProducts();
      const idx = list.findIndex((p) => p.id === id);
      if (idx === -1) return null;
      const current = list[idx];
      const economics = computeProductEconomics({
        pricePerPcs: updates.pricePerPcs ?? current.pricePerPcs,
        hppBahanBaku: updates.hppBahanBaku ?? current.hppBahanBaku,
        hppTintaSablon: updates.hppTintaSablon ?? current.hppTintaSablon,
        hppTenagaKerja: updates.hppTenagaKerja ?? current.hppTenagaKerja,
        hppKemasan: updates.hppKemasan ?? current.hppKemasan,
        hppOverhead: updates.hppOverhead ?? current.hppOverhead,
      });

      const updated: ProductTemplate = {
        ...current,
        name: updates.name !== undefined ? updates.name.trim() : current.name,
        specs: updates.specs !== undefined ? updates.specs.trim() : current.specs,
        notes: updates.notes !== undefined ? updates.notes.trim() || undefined : current.notes,
        ...economics,
        updatedAt: nowIso,
      };
      list[idx] = updated;
      list.sort((a, b) => a.name.localeCompare(b.name, 'id-ID'));
      writeLocalProducts(list);
      return updated;
    };

    if (!supabase) {
      return { data: applyLocalUpdate(), storageMode: 'local' };
    }

    const { data: existing, error: fetchError } = await supabase
      .from('products')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (fetchError) {
      if (isMissingTableError(fetchError)) {
        return { data: applyLocalUpdate(), storageMode: 'local' };
      }
      throw new Error(fetchError.message || 'Gagal mengambil data produk untuk diperbarui.');
    }

    if (!existing) {
      return { data: null, storageMode: 'supabase' };
    }

    const current = mapDbRowToProduct(existing as DbProductRow);
    const economics = computeProductEconomics({
      pricePerPcs: updates.pricePerPcs ?? current.pricePerPcs,
      hppBahanBaku: updates.hppBahanBaku ?? current.hppBahanBaku,
      hppTintaSablon: updates.hppTintaSablon ?? current.hppTintaSablon,
      hppTenagaKerja: updates.hppTenagaKerja ?? current.hppTenagaKerja,
      hppKemasan: updates.hppKemasan ?? current.hppKemasan,
      hppOverhead: updates.hppOverhead ?? current.hppOverhead,
    });

    const payload: Record<string, unknown> = {
      name: updates.name !== undefined ? updates.name.trim() : current.name,
      specs: updates.specs !== undefined ? updates.specs.trim() : current.specs,
      price_per_pcs: economics.pricePerPcs,
      hpp_bahan_baku: economics.hppBahanBaku,
      hpp_tinta_sablon: economics.hppTintaSablon,
      hpp_tenaga_kerja: economics.hppTenagaKerja,
      hpp_kemasan: economics.hppKemasan,
      hpp_overhead: economics.hppOverhead,
      total_hpp_per_pcs: economics.totalHppPerPcs,
      profit_per_pcs: economics.profitPerPcs,
      margin_pct: economics.marginPct,
      notes: updates.notes !== undefined ? updates.notes.trim() || null : (current.notes ?? null),
      updated_at: nowIso,
    };

    const { data, error } = await supabase
      .from('products')
      .update(payload)
      .eq('id', id)
      .select('*')
      .single();

    if (error || !data) {
      throw new Error(error?.message || 'Gagal memperbarui produk.');
    }

    return {
      data: mapDbRowToProduct(data as DbProductRow),
      storageMode: 'supabase',
    };
  },

  async deleteProduct(id: string): Promise<boolean> {
    const deleteLocal = () => {
      const next = readLocalProducts().filter((p) => p.id !== id);
      writeLocalProducts(next);
    };

    if (!supabase) {
      deleteLocal();
      return true;
    }

    const { error } = await supabase.from('products').delete().eq('id', id);
    if (error) {
      if (isMissingTableError(error)) {
        deleteLocal();
        return true;
      }
      throw new Error(error.message || 'Gagal menghapus produk dari katalog.');
    }
    return true;
  },
};
