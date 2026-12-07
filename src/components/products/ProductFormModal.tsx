'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { AlertTriangle, Calculator, Package, Save, X } from 'lucide-react';
import { CreateProductInput, ProductTemplate } from '@/types/product';
import { computeProductEconomics, getMarginBadgeClass } from '@/lib/productUtils';
import { formatPercent, formatRp, parseNumericTextInput } from '@/lib/utils';

export interface ProductFormModalProps {
  product: ProductTemplate | null;
  onClose: () => void;
  onSave: (input: CreateProductInput) => Promise<void>;
}

export default function ProductFormModal({
  product,
  onClose,
  onSave,
}: ProductFormModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const nameId = useId();
  const specsId = useId();
  const priceId = useId();
  const bahanId = useId();
  const tintaId = useId();
  const kerjaId = useId();
  const kemasanId = useId();
  const overheadId = useId();
  const notesId = useId();

  const [name, setName] = useState(product?.name ?? '');
  const [specs, setSpecs] = useState(product?.specs ?? '');
  const [pricePerPcs, setPricePerPcs] = useState<number>(product?.pricePerPcs ?? 0);
  const [hppBahanBaku, setHppBahanBaku] = useState<number>(product?.hppBahanBaku ?? 0);
  const [hppTintaSablon, setHppTintaSablon] = useState<number>(product?.hppTintaSablon ?? 0);
  const [hppTenagaKerja, setHppTenagaKerja] = useState<number>(product?.hppTenagaKerja ?? 0);
  const [hppKemasan, setHppKemasan] = useState<number>(product?.hppKemasan ?? 0);
  const [hppOverhead, setHppOverhead] = useState<number>(product?.hppOverhead ?? 0);
  const [notes, setNotes] = useState(product?.notes ?? '');
  const [errorMsg, setErrorMsg] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open) {
      try {
        dialog.showModal();
      } catch {
        // Already open
      }
    }
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);

  const economics = computeProductEconomics({
    pricePerPcs,
    hppBahanBaku,
    hppTintaSablon,
    hppTenagaKerja,
    hppKemasan,
    hppOverhead,
  });

  const selectOnFocus = (e: React.FocusEvent<HTMLInputElement>) => e.target.select();

  const handleNumericChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: React.Dispatch<React.SetStateAction<number>>
  ) => {
    const { cleaned, value } = parseNumericTextInput(e.target.value);
    if (e.target.value !== cleaned) {
      e.target.value = cleaned;
    }
    setter(value);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMsg('Nama produk wajib diisi.');
      return;
    }
    setSaving(true);
    setErrorMsg('');
    try {
      await onSave({
        name: name.trim(),
        specs: specs.trim(),
        pricePerPcs,
        hppBahanBaku,
        hppTintaSablon,
        hppTenagaKerja,
        hppKemasan,
        hppOverhead,
        notes: notes.trim() || undefined,
      });
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan produk.');
      setSaving(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: saving ? 'none' : 'any' } as Record<string, string>)}
      onCancel={(e) => {
        e.preventDefault();
        if (!saving) onClose();
      }}
      className="m-auto w-full sm:max-w-2xl max-h-[92vh] rounded-t-[20px] sm:rounded-[20px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-0 text-[var(--text)] popover-shadow overflow-hidden"
    >
      <div className="flex flex-col max-h-[92vh]">
        <div className="shrink-0 px-5 py-4 border-b border-[var(--border)] bg-[var(--surface-elevated)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-tint)] text-[var(--accent-ink)]">
              <Package className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 id={titleId} className="text-[16px] font-semibold text-[var(--text)] truncate">
                {product ? `Edit produk: ${product.name}` : 'Tambah produk ke katalog'}
              </h2>
              <p className="text-[12px] text-[var(--text-muted)]">
                Harga jual dan 5 komponen HPP otomatis dipakai saat pilih produk di pesanan
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Tutup form katalog produk"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)] transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form
          id="product-catalog-form"
          onSubmit={(e) => void handleSubmit(e)}
          className="flex-1 overflow-y-auto overscroll-contain p-5 space-y-5"
        >
          {errorMsg && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-[var(--status-red-bg)] border border-[var(--status-red-border)] text-[var(--status-red-ink)] text-[13px] flex items-center gap-2"
            >
              <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}

          <section className="space-y-3">
            <h3 className="text-[13px] font-semibold text-[var(--text)]">Identitas & harga jual</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label
                  htmlFor={nameId}
                  className="block text-[12px] font-medium text-[var(--text-muted)] mb-1"
                >
                  Nama produk <span className="text-[var(--status-red-ink)]">*</span>
                </label>
                <input
                  id={nameId}
                  name="name"
                  type="text"
                  required
                  autoFocus
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Ganci Akrilik 2 Sisi 5x5 cm"
                  className="w-full h-9 px-3 text-[13px] bg-[var(--surface)] border border-[var(--control-border)] rounded-lg text-[var(--text)]"
                />
              </div>

              <div>
                <label
                  htmlFor={priceId}
                  className="block text-[12px] font-medium text-[var(--text-muted)] mb-1"
                >
                  Harga jual satuan (Rp)
                </label>
                <input
                  id={priceId}
                  name="pricePerPcs"
                  type="text"
                  inputMode="numeric"
                  placeholder="6500"
                  value={pricePerPcs > 0 ? String(pricePerPcs) : ''}
                  onFocus={selectOnFocus}
                  onChange={(e) => handleNumericChange(e, setPricePerPcs)}
                  className="w-full h-9 px-3 text-[13px] font-semibold font-mono-num bg-[var(--surface)] border border-[var(--control-border)] rounded-lg text-[var(--text)]"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor={specsId}
                  className="block text-[12px] font-medium text-[var(--text-muted)] mb-1"
                >
                  Spesifikasi default
                </label>
                <input
                  id={specsId}
                  name="specs"
                  type="text"
                  value={specs}
                  onChange={(e) => setSpecs(e.target.value)}
                  placeholder="Akrilik 3mm, sablon 2 sisi, ring putar"
                  className="w-full h-9 px-3 text-[13px] bg-[var(--surface)] border border-[var(--control-border)] rounded-lg text-[var(--text)]"
                />
              </div>
            </div>
          </section>

          <section className="p-4 rounded-xl border border-[var(--border)] bg-[var(--canvas)] space-y-3">
            <div className="flex items-center gap-2">
              <Calculator className="w-4 h-4 text-[var(--accent-ink)]" aria-hidden="true" />
              <h3 className="text-[13px] font-semibold text-[var(--text)]">
                Rincian modal (HPP per pcs)
              </h3>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              <div>
                <label
                  htmlFor={bahanId}
                  className="block text-[12px] font-medium text-[var(--text-muted)] mb-1"
                >
                  Bahan baku
                </label>
                <input
                  id={bahanId}
                  name="hppBahanBaku"
                  type="text"
                  inputMode="numeric"
                  placeholder="0"
                  value={hppBahanBaku > 0 ? String(hppBahanBaku) : ''}
                  onFocus={selectOnFocus}
                  onChange={(e) => handleNumericChange(e, setHppBahanBaku)}
                  className="w-full h-9 px-2.5 text-[13px] font-mono-num bg-[var(--surface)] border border-[var(--control-border)] rounded-lg"
                />
              </div>

              <div>
                <label
                  htmlFor={tintaId}
                  className="block text-[12px] font-medium text-[var(--text-muted)] mb-1"
                >
                  Tinta sablon
                </label>
                <input
                  id={tintaId}
                  name="hppTintaSablon"
                  type="text"
                  inputMode="numeric"
                  placeholder="0"
                  value={hppTintaSablon > 0 ? String(hppTintaSablon) : ''}
                  onFocus={selectOnFocus}
                  onChange={(e) => handleNumericChange(e, setHppTintaSablon)}
                  className="w-full h-9 px-2.5 text-[13px] font-mono-num bg-[var(--surface)] border border-[var(--control-border)] rounded-lg"
                />
              </div>

              <div>
                <label
                  htmlFor={kerjaId}
                  className="block text-[12px] font-medium text-[var(--text-muted)] mb-1"
                >
                  Tenaga kerja
                </label>
                <input
                  id={kerjaId}
                  name="hppTenagaKerja"
                  type="text"
                  inputMode="numeric"
                  placeholder="0"
                  value={hppTenagaKerja > 0 ? String(hppTenagaKerja) : ''}
                  onFocus={selectOnFocus}
                  onChange={(e) => handleNumericChange(e, setHppTenagaKerja)}
                  className="w-full h-9 px-2.5 text-[13px] font-mono-num bg-[var(--surface)] border border-[var(--control-border)] rounded-lg"
                />
              </div>

              <div>
                <label
                  htmlFor={kemasanId}
                  className="block text-[12px] font-medium text-[var(--text-muted)] mb-1"
                >
                  Kemasan
                </label>
                <input
                  id={kemasanId}
                  name="hppKemasan"
                  type="text"
                  inputMode="numeric"
                  placeholder="0"
                  value={hppKemasan > 0 ? String(hppKemasan) : ''}
                  onFocus={selectOnFocus}
                  onChange={(e) => handleNumericChange(e, setHppKemasan)}
                  className="w-full h-9 px-2.5 text-[13px] font-mono-num bg-[var(--surface)] border border-[var(--control-border)] rounded-lg"
                />
              </div>

              <div>
                <label
                  htmlFor={overheadId}
                  className="block text-[12px] font-medium text-[var(--text-muted)] mb-1"
                >
                  Overhead
                </label>
                <input
                  id={overheadId}
                  name="hppOverhead"
                  type="text"
                  inputMode="numeric"
                  placeholder="0"
                  value={hppOverhead > 0 ? String(hppOverhead) : ''}
                  onFocus={selectOnFocus}
                  onChange={(e) => handleNumericChange(e, setHppOverhead)}
                  className="w-full h-9 px-2.5 text-[13px] font-mono-num bg-[var(--surface)] border border-[var(--control-border)] rounded-lg"
                />
              </div>
            </div>

            <div className="p-3 bg-[var(--surface)] rounded-lg border border-[var(--border)] grid grid-cols-3 gap-3">
              <div>
                <span className="block text-[12px] text-[var(--text-muted)]">Total HPP / pcs</span>
                <p className="mt-0.5 text-[14px] font-semibold font-mono-num text-[var(--text)]">
                  {formatRp(economics.totalHppPerPcs)}
                </p>
              </div>
              <div>
                <span className="block text-[12px] text-[var(--text-muted)]">Laba / pcs</span>
                <p
                  className={`mt-0.5 text-[14px] font-semibold font-mono-num ${
                    economics.profitPerPcs < 0
                      ? 'text-[var(--status-red-ink)]'
                      : 'text-[var(--status-green-ink)]'
                  }`}
                >
                  {formatRp(economics.profitPerPcs)}
                </p>
              </div>
              <div>
                <span className="block text-[12px] text-[var(--text-muted)]">Margin otomatis</span>
                <div className="mt-0.5">
                  <span
                    className={`inline-flex items-center px-2 h-6 rounded-full text-[12px] font-semibold font-mono-num ${getMarginBadgeClass(economics.marginPct)}`}
                  >
                    {formatPercent(economics.marginPct, 1)}
                  </span>
                </div>
              </div>
            </div>
          </section>

          <div>
            <label
              htmlFor={notesId}
              className="block text-[12px] font-medium text-[var(--text-muted)] mb-1"
            >
              Catatan internal (opsional)
            </label>
            <textarea
              id={notesId}
              name="notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Catatan pemasok bahan atau variasi ukuran"
              className="w-full px-3 py-2 text-[13px] bg-[var(--surface)] border border-[var(--control-border)] rounded-lg text-[var(--text)]"
            />
          </div>
        </form>

        <div className="shrink-0 px-5 py-3.5 bg-[var(--surface-elevated)] border-t border-[var(--border)] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="min-h-[38px] px-4 rounded-full bg-[var(--surface-muted)] text-[13px] font-medium text-[var(--text)] hover:brightness-95 transition-[filter]"
          >
            Batal
          </button>
          <button
            type="submit"
            form="product-catalog-form"
            disabled={saving}
            className="min-h-[38px] px-5 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[13px] font-semibold text-[var(--accent-fg)] flex items-center gap-1.5 disabled:opacity-60 transition-colors"
          >
            <Save className="w-4 h-4" aria-hidden="true" />
            <span>{saving ? 'Menyimpan...' : 'Simpan produk'}</span>
          </button>
        </div>
      </div>
    </dialog>
  );
}
