'use client';

import React, { useMemo, useState } from 'react';
import {
  Edit2,
  Plus,
  Trash2,
} from 'lucide-react';
import { useProducts } from '@/context/ProductContext';
import { CreateProductInput, ProductTemplate } from '@/types/product';
import { getMarginBadgeClass } from '@/lib/productUtils';
import { cn, formatPercent, formatRp } from '@/lib/utils';
import PageHeader from '@/components/shared/PageHeader';
import Toolbar from '@/components/shared/Toolbar';
import DataTable, { DataTableColumn } from '@/components/shared/DataTable';
import RowMenu from '@/components/shared/RowMenu';
import RowActions, { createToggleDetailMenuItem } from '@/components/shared/RowActions';
import { EmptyState, ErrorState, SkeletonTable } from '@/components/shared/StateViews';
import { useToast } from '@/components/shared/ToastProvider';
import ProductFormModal from '@/components/products/ProductFormModal';

export default function ProductsPage() {
  const {
    products,
    loading,
    error,
    refreshProducts,
    createProduct,
    updateProduct,
    softDeleteProduct,
  } = useProducts();
  const { showToast } = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<string[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductTemplate | null>(null);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.specs.toLowerCase().includes(q) ||
        (p.notes && p.notes.toLowerCase().includes(q))
    );
  }, [products, searchQuery]);

  const avgMargin = useMemo(() => {
    if (products.length === 0) return 0;
    const sum = products.reduce((acc, p) => acc + p.marginPct, 0);
    return Math.round((sum / products.length) * 10) / 10;
  }, [products]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSave = async (input: CreateProductInput) => {
    if (editingProduct) {
      await updateProduct(editingProduct.id, input);
      showToast({ message: `Produk "${input.name}" diperbarui`, tone: 'success' });
    } else {
      await createProduct(input);
      showToast({ message: `Produk "${input.name}" ditambahkan ke katalog`, tone: 'success' });
    }
  };

  const handleSoftDelete = (product: ProductTemplate) => {
    const undo = softDeleteProduct(product, 8000);
    showToast({
      message: `Produk "${product.name}" dihapus`,
      tone: 'warning',
      durationMs: 8000,
      undoLabel: 'Urungkan',
      onUndo: () => {
        undo();
        showToast({ message: `Produk "${product.name}" dipulihkan`, tone: 'success' });
      },
    });
  };

  const columns: DataTableColumn<ProductTemplate>[] = [
    {
      key: 'product',
      header: 'Produk & Spesifikasi',
      colWidth: 'auto',
      priority: 'core',
      cellClassName: 'min-w-0',
      renderCell: (p) => (
        <div className="min-w-0 leading-tight" title={p.specs ? `${p.name} · ${p.specs}` : p.name}>
          <div className="text-[13.5px] font-semibold text-[var(--text)] truncate">{p.name}</div>
          <div className="text-[12px] text-[var(--text-muted)] truncate mt-0.5">
            {p.specs || 'Tanpa spesifikasi default'}
          </div>
        </div>
      ),
    },
    {
      key: 'price',
      header: 'Harga Jual / pcs',
      align: 'right',
      colWidth: '132px',
      priority: 'core',
      cellClassName: 'whitespace-nowrap',
      renderCell: (p) => (
        <span className="text-[13.5px] font-semibold font-mono-num text-[var(--text)]">
          {formatRp(p.pricePerPcs)}
        </span>
      ),
    },
    {
      key: 'hpp',
      header: 'Modal HPP / pcs',
      align: 'right',
      colWidth: '132px',
      priority: 'secondary',
      cellClassName: 'whitespace-nowrap',
      renderCell: (p) => (
        <span className="text-[13px] font-medium font-mono-num text-[var(--text-muted)]">
          {formatRp(p.totalHppPerPcs)}
        </span>
      ),
    },
    {
      key: 'profit',
      header: 'Laba & Margin',
      align: 'right',
      colWidth: '148px',
      priority: 'core',
      cellClassName: 'whitespace-nowrap',
      renderCell: (p) => (
        <div className="inline-flex flex-col items-end leading-tight">
          <span
            className={cn(
              'text-[13px] font-semibold font-mono-num',
              p.profitPerPcs < 0 ? 'text-[var(--status-red-ink)]' : 'text-[var(--text)]'
            )}
          >
            {formatRp(p.profitPerPcs)}
          </span>
          <span
            className={cn(
              'mt-1 inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold font-mono-num',
              getMarginBadgeClass(p.marginPct)
            )}
          >
            {formatPercent(p.marginPct, 1)}
          </span>
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Aksi',
      align: 'right',
      colWidth: '132px',
      priority: 'core',
      cellClassName: 'whitespace-nowrap',
      renderCell: (p) => (
        <RowActions
          itemLabel={`produk ${p.name}`}
          isExpanded={expandedIds.includes(p.id)}
          onToggleExpand={() => toggleExpand(p.id)}
          onDelete={() => handleSoftDelete(p)}
          deleteTitle={`Hapus produk ${p.name}`}
          menuItems={[
            {
              id: 'edit',
              label: 'Edit produk',
              icon: <Edit2 className="w-3.5 h-3.5" aria-hidden="true" />,
              onSelect: () => {
                setEditingProduct(p);
                setModalOpen(true);
              },
            },
            {
              id: 'delete',
              label: 'Hapus produk',
              tone: 'danger',
              icon: <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />,
              onSelect: () => handleSoftDelete(p),
            },
          ]}
        />
      ),
    },
  ];

  const renderExpanded = (p: ProductTemplate) => (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
      <div>
        <div className="text-[12px] font-semibold text-[var(--text-muted)] mb-2">
          Rincian modal (HPP per pcs)
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[12px] font-mono-num">
          <span className="font-sans text-[var(--text-muted)]">Bahan baku</span>
          <span className="text-right font-medium text-[var(--text)]">{formatRp(p.hppBahanBaku)}</span>
          <span className="font-sans text-[var(--text-muted)]">Tinta sablon</span>
          <span className="text-right font-medium text-[var(--text)]">{formatRp(p.hppTintaSablon)}</span>
          <span className="font-sans text-[var(--text-muted)]">Tenaga kerja</span>
          <span className="text-right font-medium text-[var(--text)]">{formatRp(p.hppTenagaKerja)}</span>
          <span className="font-sans text-[var(--text-muted)]">Kemasan</span>
          <span className="text-right font-medium text-[var(--text)]">{formatRp(p.hppKemasan)}</span>
          <span className="font-sans text-[var(--text-muted)]">Overhead</span>
          <span className="text-right font-medium text-[var(--text)]">{formatRp(p.hppOverhead)}</span>
          <span className="font-sans font-semibold text-[var(--text)] border-t border-[var(--border)] pt-1">
            Total HPP / pcs
          </span>
          <span className="text-right font-semibold text-[var(--text)] border-t border-[var(--border)] pt-1">
            {formatRp(p.totalHppPerPcs)}
          </span>
        </div>
      </div>

      <div className="space-y-2">
        <div className="text-[12px] font-semibold text-[var(--text-muted)]">
          Spesifikasi & catatan
        </div>
        <p className="text-[13px] text-[var(--text)] break-words">
          <span className="font-medium text-[var(--text-muted)]">Spesifikasi:</span>{' '}
          {p.specs || 'Belum diisi'}
        </p>
        {p.notes && (
          <p className="text-[13px] text-[var(--text)] break-words">
            <span className="font-medium text-[var(--text-muted)]">Catatan:</span> {p.notes}
          </p>
        )}
        <div className="pt-1">
          <button
            type="button"
            onClick={() => {
              setEditingProduct(p);
              setModalOpen(true);
            }}
            className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[var(--accent)] px-3.5 text-[12px] font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors"
          >
            <Edit2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Edit produk</span>
          </button>
        </div>
      </div>
    </div>
  );

  const summaryCopy = loading
    ? 'Memuat daftar produk...'
    : products.length === 0
      ? '0 produk tersimpan · Tambah produk untuk aktifkan auto-isi di pesanan'
      : `${products.length} produk tersimpan · Rata-rata margin ${formatPercent(avgMargin, 1)} · Kalkulator tersedia di sidebar Umum`;

  return (
    <div>
      <PageHeader
        title="Katalog Produk"
        summary={summaryCopy}
        actions={
          <button
            type="button"
            onClick={() => {
              setEditingProduct(null);
              setModalOpen(true);
            }}
            className="inline-flex h-[38px] items-center gap-2.5 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] pl-4 pr-2.5 text-[13px] font-semibold text-[var(--accent-fg)] transition-colors"
          >
            <span>Tambah Produk</span>
            <span
              aria-hidden="true"
              className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[var(--accent-fg)] text-[#ffffff]"
            >
              <Plus className="w-3 h-3" strokeWidth={2.6} />
            </span>
          </button>
        }
      />

      {loading ? (
        <SkeletonTable rows={5} />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void refreshProducts()} />
      ) : (
        <DataTable
          caption="Daftar produk katalog beserta harga jual, modal HPP per pcs, dan margin otomatis"
          rows={filteredProducts}
          getRowId={(p) => p.id}
          columns={columns}
          fixedLayout
          expandTriggerInActions
          expandedIds={expandedIds}
          onToggleExpand={toggleExpand}
          renderExpandedRow={renderExpanded}
          cardHeaderSlot={
            <Toolbar
              embeddedInCard
              searchValue={searchQuery}
              onSearchChange={setSearchQuery}
              searchLabel="Cari produk katalog"
              searchPlaceholder="Cari nama produk atau spesifikasi"
            />
          }
          emptySlot={
            products.length === 0 ? (
              <EmptyState
                variant="empty-data"
                title="Belum ada produk di katalog"
                description="Simpan produk seperti Ganci Akrilik, Pin Peniti, atau Lanyard beserta harga dan modalnya agar form input pesanan terisi otomatis."
                actionLabel="Tambah produk pertama"
                onAction={() => {
                  setEditingProduct(null);
                  setModalOpen(true);
                }}
              />
            ) : (
              <EmptyState
                variant="empty-filter"
                onResetFilter={() => setSearchQuery('')}
              />
            )
          }
          renderMobileCard={(p, { isExpanded }) => (
            <article className="rounded-[16px] bg-[var(--surface-elevated)] p-3.5 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <button
                  type="button"
                  onClick={() => toggleExpand(p.id)}
                  aria-expanded={isExpanded}
                  className="min-w-0 text-left flex-1"
                >
                  <div className="text-[14px] font-semibold text-[var(--text)] truncate">
                    {p.name}
                  </div>
                  <div className="text-[12px] text-[var(--text-muted)] truncate mt-0.5">
                    {p.specs || 'Tanpa spesifikasi default'}
                  </div>
                </button>
                <RowMenu
                  ariaLabel={`Menu aksi untuk ${p.name}`}
                  items={[
                    createToggleDetailMenuItem(isExpanded, () => toggleExpand(p.id)),
                    {
                      id: 'edit',
                      label: 'Edit produk',
                      icon: <Edit2 className="w-3.5 h-3.5" aria-hidden="true" />,
                      onSelect: () => {
                        setEditingProduct(p);
                        setModalOpen(true);
                      },
                    },
                    {
                      id: 'delete',
                      label: 'Hapus produk',
                      tone: 'danger',
                      icon: <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />,
                      onSelect: () => handleSoftDelete(p),
                    },
                  ]}
                />
              </div>

              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[var(--border)] text-[12px]">
                <div>
                  <span className="block text-[var(--text-muted)]">Harga jual</span>
                  <span className="font-semibold font-mono-num text-[var(--text)]">
                    {formatRp(p.pricePerPcs)}
                  </span>
                </div>
                <div>
                  <span className="block text-[var(--text-muted)]">Modal HPP</span>
                  <span className="font-medium font-mono-num text-[var(--text-muted)]">
                    {formatRp(p.totalHppPerPcs)}
                  </span>
                </div>
                <div className="text-right">
                  <span className="block text-[var(--text-muted)]">Laba / pcs</span>
                  <span
                    className={cn(
                      'font-semibold font-mono-num',
                      p.profitPerPcs < 0
                        ? 'text-[var(--status-red-ink)]'
                        : 'text-[var(--status-green-ink)]'
                    )}
                  >
                    {formatRp(p.profitPerPcs)} ({formatPercent(p.marginPct, 0)})
                  </span>
                </div>
              </div>

              {isExpanded && (
                <div className="pt-2.5 border-t border-[var(--border)]">
                  {renderExpanded(p)}
                </div>
              )}
            </article>
          )}
        />
      )}

      {modalOpen && (
        <ProductFormModal
          key={editingProduct?.id ?? 'new-product'}
          product={editingProduct}
          onClose={() => {
            setModalOpen(false);
            setEditingProduct(null);
          }}
          onSave={handleSave}
        />
      )}
    </div>
  );
}
