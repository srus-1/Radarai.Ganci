'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  CreateProductInput,
  ProductStorageMode,
  ProductTemplate,
  UpdateProductInput,
} from '@/types/product';
import { productService } from '@/lib/productService';
import { computeProductEconomics } from '@/lib/productUtils';

export interface ProductContextType {
  products: ProductTemplate[];
  loading: boolean;
  error: string | null;
  storageMode: ProductStorageMode;
  refreshProducts: () => Promise<void>;
  createProduct: (input: CreateProductInput) => Promise<ProductTemplate>;
  updateProduct: (id: string, updates: UpdateProductInput) => Promise<ProductTemplate | null>;
  deleteProduct: (id: string) => Promise<boolean>;
  softDeleteProduct: (product: ProductTemplate, undoWindowMs?: number) => () => void;
}

const ProductContext = createContext<ProductContextType | undefined>(undefined);

export function ProductProvider({ children }: { children: React.ReactNode }) {
  const [products, setProducts] = useState<ProductTemplate[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [storageMode, setStorageMode] = useState<ProductStorageMode>('supabase');
  const productsRef = useRef<ProductTemplate[]>(products);
  const pendingDeletesRef = useRef<
    Map<string, { timer: ReturnType<typeof setTimeout>; commit: () => void }>
  >(new Map());

  useEffect(() => {
    productsRef.current = products;
  }, [products]);

  const refreshProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await productService.getProducts();
      setProducts(res.products);
      setStorageMode(res.storageMode);
      if (res.error) setError(res.error);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat katalog produk.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    productService
      .getProducts()
      .then((res) => {
        if (!mounted) return;
        setProducts(res.products);
        setStorageMode(res.storageMode);
        if (res.error) setError(res.error);
      })
      .catch((err) => {
        if (!mounted) return;
        setError(err instanceof Error ? err.message : 'Gagal memuat katalog produk.');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const pending = pendingDeletesRef.current;
    return () => {
      pending.forEach(({ timer, commit }) => {
        clearTimeout(timer);
        commit();
      });
      pending.clear();
    };
  }, []);

  const handleCreateProduct = useCallback(async (input: CreateProductInput): Promise<ProductTemplate> => {
    const nowIso = new Date().toISOString();
    const economics = computeProductEconomics(input);
    const tempId = `opt-prd-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const optimistic: ProductTemplate = {
      id: tempId,
      name: input.name.trim(),
      specs: (input.specs ?? '').trim(),
      ...economics,
      notes: input.notes?.trim() || undefined,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    setProducts((prev) =>
      [optimistic, ...prev].sort((a, b) => a.name.localeCompare(b.name, 'id-ID'))
    );

    try {
      const res = await productService.createProduct(input);
      setStorageMode(res.storageMode);
      setProducts((curr) =>
        curr
          .map((p) => (p.id === tempId ? res.data : p))
          .sort((a, b) => a.name.localeCompare(b.name, 'id-ID'))
      );
      return res.data;
    } catch (err) {
      setProducts((curr) => curr.filter((p) => p.id !== tempId));
      throw err;
    }
  }, []);

  const handleUpdateProduct = useCallback(
    async (id: string, updates: UpdateProductInput): Promise<ProductTemplate | null> => {
      const target = productsRef.current.find((p) => p.id === id);
      if (!target) return null;

      const economics = computeProductEconomics({
        pricePerPcs: updates.pricePerPcs ?? target.pricePerPcs,
        hppBahanBaku: updates.hppBahanBaku ?? target.hppBahanBaku,
        hppTintaSablon: updates.hppTintaSablon ?? target.hppTintaSablon,
        hppTenagaKerja: updates.hppTenagaKerja ?? target.hppTenagaKerja,
        hppKemasan: updates.hppKemasan ?? target.hppKemasan,
        hppOverhead: updates.hppOverhead ?? target.hppOverhead,
      });

      const optimistic: ProductTemplate = {
        ...target,
        name: updates.name !== undefined ? updates.name.trim() : target.name,
        specs: updates.specs !== undefined ? updates.specs.trim() : target.specs,
        notes: updates.notes !== undefined ? updates.notes.trim() || undefined : target.notes,
        ...economics,
        updatedAt: new Date().toISOString(),
      };

      setProducts((curr) =>
        curr
          .map((p) => (p.id === id ? optimistic : p))
          .sort((a, b) => a.name.localeCompare(b.name, 'id-ID'))
      );

      try {
        const res = await productService.updateProduct(id, updates);
        setStorageMode(res.storageMode);
        if (!res.data) {
          setProducts((curr) => curr.filter((p) => p.id !== id));
          throw new Error('Produk tidak ditemukan atau sudah dihapus.');
        }
        setProducts((curr) =>
          curr
            .map((p) => (p.id === id ? res.data! : p))
            .sort((a, b) => a.name.localeCompare(b.name, 'id-ID'))
        );
        return res.data;
      } catch (err) {
        if (err instanceof Error && err.message === 'Produk tidak ditemukan atau sudah dihapus.') {
          throw err;
        }
        setProducts((curr) =>
          curr
            .map((p) => (p.id === id ? target : p))
            .sort((a, b) => a.name.localeCompare(b.name, 'id-ID'))
        );
        throw err;
      }
    },
    []
  );

  const handleDeleteProduct = useCallback(async (id: string): Promise<boolean> => {
    const removed = productsRef.current.find((p) => p.id === id);
    setProducts((curr) => curr.filter((p) => p.id !== id));
    try {
      return await productService.deleteProduct(id);
    } catch (err) {
      if (removed) {
        setProducts((curr) =>
          curr.some((p) => p.id === id)
            ? curr
            : [...curr, removed].sort((a, b) => a.name.localeCompare(b.name, 'id-ID'))
        );
      }
      throw err;
    }
  }, []);

  const handleSoftDeleteProduct = useCallback(
    (target: ProductTemplate, undoWindowMs = 8000): (() => void) => {
      const existing = pendingDeletesRef.current.get(target.id);
      if (existing) {
        clearTimeout(existing.timer);
        pendingDeletesRef.current.delete(target.id);
      }

      setProducts((curr) => curr.filter((p) => p.id !== target.id));

      const commit = () => {
        pendingDeletesRef.current.delete(target.id);
        void productService.deleteProduct(target.id).catch(() => {
          setProducts((curr) =>
            curr.some((p) => p.id === target.id)
              ? curr
              : [...curr, target].sort((a, b) => a.name.localeCompare(b.name, 'id-ID'))
          );
        });
      };

      const timer = setTimeout(commit, undoWindowMs);
      pendingDeletesRef.current.set(target.id, { timer, commit });

      return () => {
        const active = pendingDeletesRef.current.get(target.id);
        if (active) {
          clearTimeout(active.timer);
          pendingDeletesRef.current.delete(target.id);
        }
        setProducts((curr) =>
          curr.some((p) => p.id === target.id)
            ? curr
            : [...curr, target].sort((a, b) => a.name.localeCompare(b.name, 'id-ID'))
        );
      };
    },
    []
  );

  const value = useMemo<ProductContextType>(
    () => ({
      products,
      loading,
      error,
      storageMode,
      refreshProducts,
      createProduct: handleCreateProduct,
      updateProduct: handleUpdateProduct,
      deleteProduct: handleDeleteProduct,
      softDeleteProduct: handleSoftDeleteProduct,
    }),
    [
      products,
      loading,
      error,
      storageMode,
      refreshProducts,
      handleCreateProduct,
      handleUpdateProduct,
      handleDeleteProduct,
      handleSoftDeleteProduct,
    ]
  );

  return <ProductContext.Provider value={value}>{children}</ProductContext.Provider>;
}

export function useProducts() {
  const ctx = useContext(ProductContext);
  if (!ctx) {
    throw new Error('useProducts must be used within a ProductProvider');
  }
  return ctx;
}
