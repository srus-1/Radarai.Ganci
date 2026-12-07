'use client';

import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Calculator,
  Check,
  ChevronDown,
  Package,
  Save,
  TrendingUp,
  X,
} from 'lucide-react';
import { useOrders } from '@/context/OrderContext';
import { useProducts } from '@/context/ProductContext';
import { CreateOrderInput, Order, PaymentStatus, ProcessStatus } from '@/types/order';
import { ProductTemplate } from '@/types/product';
import { getMarginBadgeClass } from '@/lib/productUtils';
import {
  calculateHPP,
  calculateMargin,
  formatPercent,
  formatRp,
  parseNumericTextInput,
  toLocalDateString,
} from '@/lib/utils';
import { useToast } from '@/components/shared/ToastProvider';

interface OrderFormContentProps {
  editingOrder: Order | null;
  onClose: () => void;
  createOrder: (data: CreateOrderInput) => Promise<Order>;
  updateOrder: (id: string, updates: Partial<Order>) => Promise<Order | null>;
}

function OrderFormContent({
  editingOrder,
  onClose,
  createOrder,
  updateOrder,
}: OrderFormContentProps) {
  const { showToast } = useToast();
  const { products } = useProducts();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const productComboboxRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const buyerNameId = useId();
  const buyerPhoneId = useId();
  const productNameId = useId();
  const productListId = useId();
  const orderDateId = useId();
  const specsId = useId();
  const qtyId = useId();
  const priceId = useId();
  const hppBahanId = useId();
  const hppTintaId = useId();
  const hppKerjaId = useId();
  const hppKemasanId = useId();
  const hppOverheadId = useId();
  const paymentStatusId = useId();
  const dpAmountId = useId();
  const processStatusId = useId();
  const notesId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open) {
      try {
        dialog.showModal();
      } catch {
        // Ignore if already open
      }
    }
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);

  const [buyerName, setBuyerName] = useState<string>(() => editingOrder?.buyerName ?? '');
  const [buyerPhone, setBuyerPhone] = useState<string>(() => editingOrder?.buyerPhone ?? '');
  const [productName, setProductName] = useState<string>(() => editingOrder?.productName ?? '');
  const [specs, setSpecs] = useState<string>(() => editingOrder?.specs ?? '');
  const [qty, setQty] = useState<number>(() => editingOrder?.qty ?? 0);
  const [pricePerPcs, setPricePerPcs] = useState<number>(() => editingOrder?.pricePerPcs ?? 0);
  const [orderDate, setOrderDate] = useState<string>(
    () => editingOrder?.orderDate || toLocalDateString()
  );
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>(
    () => editingOrder?.paymentStatus ?? 'BELUM_LUNAS'
  );
  const [dpAmount, setDpAmount] = useState<number>(() => editingOrder?.dpAmount ?? 0);
  const [processStatus, setProcessStatus] = useState<ProcessStatus>(
    () => editingOrder?.processStatus ?? 'ANTREAN'
  );
  const [notes, setNotes] = useState<string>(() => editingOrder?.notes ?? '');

  const [bahanBaku, setBahanBaku] = useState<number>(() => editingOrder?.hppBreakdown.bahanBaku ?? 0);
  const [tintaSablon, setTintaSablon] = useState<number>(
    () => editingOrder?.hppBreakdown.tintaSablon ?? 0
  );
  const [tenagaKerja, setTenagaKerja] = useState<number>(
    () => editingOrder?.hppBreakdown.tenagaKerja ?? 0
  );
  const [kemasan, setKemasan] = useState<number>(() => editingOrder?.hppBreakdown.kemasan ?? 0);
  const [overhead, setOverhead] = useState<number>(() => editingOrder?.hppBreakdown.overhead ?? 0);

  const [appliedProduct, setAppliedProduct] = useState<ProductTemplate | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState<boolean>(false);
  const [highlightedIdx, setHighlightedIdx] = useState<number>(-1);

  const [errorMsg, setErrorMsg] = useState<string>('');
  const [saving, setSaving] = useState<boolean>(false);

  const matchingProducts = useMemo(() => {
    const q = productName.trim().toLowerCase();
    if (!q || (appliedProduct && appliedProduct.name.toLowerCase() === q)) {
      return products;
    }
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.specs.toLowerCase().includes(q)
    );
  }, [products, productName, appliedProduct]);

  useEffect(() => {
    if (!dropdownOpen) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (!productComboboxRef.current?.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [dropdownOpen]);

  const applyProductTemplate = (template: ProductTemplate) => {
    setProductName(template.name);
    setSpecs(template.specs);
    setPricePerPcs(template.pricePerPcs);
    setBahanBaku(template.hppBahanBaku);
    setTintaSablon(template.hppTintaSablon);
    setTenagaKerja(template.hppTenagaKerja);
    setKemasan(template.hppKemasan);
    setOverhead(template.hppOverhead);
    setAppliedProduct(template);
    setDropdownOpen(false);
    setHighlightedIdx(-1);
  };

  const handleProductKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return;
    if (products.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!dropdownOpen) {
        setDropdownOpen(true);
        setHighlightedIdx(0);
      } else if (matchingProducts.length > 0) {
        setHighlightedIdx((prev) => (prev + 1) % matchingProducts.length);
      }
    } else if (e.key === 'ArrowUp' && dropdownOpen && matchingProducts.length > 0) {
      e.preventDefault();
      setHighlightedIdx((prev) => (prev <= 0 ? matchingProducts.length - 1 : prev - 1));
    } else if (e.key === 'Enter' && dropdownOpen && highlightedIdx >= 0 && matchingProducts[highlightedIdx]) {
      e.preventDefault();
      applyProductTemplate(matchingProducts[highlightedIdx]);
    } else if (e.key === 'Escape' && dropdownOpen) {
      e.preventDefault();
      e.stopPropagation();
      setDropdownOpen(false);
      setHighlightedIdx(-1);
    }
  };

  const safeQty = Math.max(0, qty || 0);
  const safePrice = Math.max(0, pricePerPcs || 0);
  const totalOmzet = safeQty * safePrice;

  const currentHpp = calculateHPP(
    {
      bahanBaku,
      tintaSablon,
      tenagaKerja,
      kemasan,
      overhead,
    },
    Math.max(1, safeQty)
  );
  const totalHppDisplay = safeQty > 0 ? currentHpp.totalHpp : 0;

  const { profit, marginPct } = calculateMargin(totalOmzet, totalHppDisplay);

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

    if (!buyerName.trim()) {
      setErrorMsg('Nama customer wajib diisi.');
      return;
    }
    if (!productName.trim()) {
      setErrorMsg('Nama produk wajib diisi.');
      return;
    }
    if (!orderDate.trim()) {
      setErrorMsg('Tanggal pesanan masuk wajib diisi.');
      return;
    }
    if (safeQty <= 0) {
      setErrorMsg('Kuantitas pesanan minimal 1 pcs.');
      return;
    }

    setSaving(true);
    setErrorMsg('');

    try {
      let normalizedDp = 0;
      if (paymentStatus === 'DP') {
        normalizedDp = dpAmount;
      } else if (paymentStatus === 'LUNAS') {
        normalizedDp = totalOmzet;
      }

      if (editingOrder) {
        await updateOrder(editingOrder.id, {
          orderDate: orderDate.trim(),
          buyerName: buyerName.trim(),
          buyerPhone: buyerPhone.trim(),
          productName: productName.trim(),
          specs: specs.trim(),
          qty: safeQty,
          pricePerPcs: safePrice,
          paymentStatus,
          dpAmount: normalizedDp,
          processStatus,
          notes: notes.trim() || undefined,
          hppBreakdown: currentHpp,
        });
        showToast({ message: `Pesanan ${editingOrder.orderNumber} diperbarui`, tone: 'success' });
      } else {
        await createOrder({
          orderDate: orderDate.trim(),
          buyerName: buyerName.trim(),
          buyerPhone: buyerPhone.trim(),
          productName: productName.trim(),
          specs: specs.trim() || 'Custom Sablon Presisi',
          qty: safeQty,
          pricePerPcs: safePrice,
          hppBreakdown: currentHpp,
          paymentStatus,
          dpAmount: normalizedDp,
          processStatus,
          designFiles: [],
          notes: notes.trim() || undefined,
        });
        showToast({ message: 'Pesanan baru disimpan', tone: 'success' });
      }
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal menyimpan pesanan. Periksa koneksi lalu coba lagi.'
      );
    } finally {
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
      className="m-auto w-full sm:max-w-3xl max-h-[92vh] rounded-t-[20px] sm:rounded-[20px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-0 text-[var(--text)] popover-shadow overflow-hidden"
    >
      <div className="flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="shrink-0 px-5 py-4 border-b border-[var(--border)] bg-[var(--surface-elevated)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-[var(--accent)] text-[var(--accent-fg)]">
              <Package className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 id={titleId} className="text-[16px] font-semibold text-[var(--text)] truncate">
                {editingOrder ? `Edit pesanan ${editingOrder.orderNumber}` : 'Input pesanan'}
              </h2>
              <p className="text-[12px] text-[var(--text-muted)]">
                Pilih produk dari katalog untuk isi otomatis harga dan HPP, atau ketik manual
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Tutup form pesanan"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)] transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Form Body */}
        <form
          id="order-form"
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

          {/* Section 1 */}
          <section className="space-y-3">
            <h3 className="text-[13px] font-semibold text-[var(--text)]">Data customer & produk</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label
                  htmlFor={buyerNameId}
                  className="block text-[12px] font-medium text-[var(--text-muted)] mb-1"
                >
                  Nama customer <span className="text-[var(--status-red-ink)]">*</span>
                </label>
                <input
                  id={buyerNameId}
                  name="buyerName"
                  type="text"
                  autoComplete="name"
                  required
                  autoFocus
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  placeholder="Nama customer"
                  className="w-full h-9 px-3 text-[13px] bg-[var(--surface)] border border-[var(--control-border)] rounded-lg text-[var(--text)]"
                />
              </div>

              <div>
                <label
                  htmlFor={buyerPhoneId}
                  className="block text-[12px] font-medium text-[var(--text-muted)] mb-1"
                >
                  No. WhatsApp
                </label>
                <input
                  id={buyerPhoneId}
                  name="buyerPhone"
                  type="tel"
                  autoComplete="tel"
                  value={buyerPhone}
                  onChange={(e) => setBuyerPhone(e.target.value)}
                  placeholder="08xxxxxxxxxx"
                  className="w-full h-9 px-3 text-[13px] font-mono-num bg-[var(--surface)] border border-[var(--control-border)] rounded-lg text-[var(--text)]"
                />
              </div>

              <div ref={productComboboxRef} className="relative">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label
                    htmlFor={productNameId}
                    className="block text-[12px] font-medium text-[var(--text-muted)]"
                  >
                    Nama produk <span className="text-[var(--status-red-ink)]">*</span>
                  </label>
                  <Link
                    href="/products"
                    onClick={onClose}
                    className="text-[12px] font-medium text-[var(--accent-ink)] hover:underline"
                  >
                    {products.length > 0 ? `Katalog (${products.length})` : 'Isi katalog produk'}
                  </Link>
                </div>
                <div className="relative">
                  <input
                    id={productNameId}
                    name="productName"
                    type="text"
                    role="combobox"
                    aria-autocomplete="list"
                    aria-expanded={dropdownOpen && products.length > 0}
                    aria-controls={dropdownOpen && products.length > 0 ? productListId : undefined}
                    required
                    value={productName}
                    onFocus={() => {
                      if (products.length > 0) setDropdownOpen(true);
                    }}
                    onChange={(e) => {
                      setProductName(e.target.value);
                      setAppliedProduct(null);
                      if (products.length > 0) {
                        setDropdownOpen(true);
                        setHighlightedIdx(-1);
                      }
                    }}
                    onKeyDown={handleProductKeyDown}
                    placeholder={
                      products.length > 0
                        ? 'Pilih dari katalog atau ketik produk...'
                        : 'Ganci akrilik 2 sisi 5x5 cm'
                    }
                    className="w-full h-9 pl-3 pr-9 text-[13px] bg-[var(--surface)] border border-[var(--control-border)] rounded-lg text-[var(--text)]"
                  />
                  {products.length > 0 && (
                    <button
                      type="button"
                      tabIndex={-1}
                      aria-label={dropdownOpen ? 'Tutup daftar produk katalog' : 'Buka daftar produk katalog'}
                      onClick={() => setDropdownOpen((prev) => !prev)}
                      className="absolute right-1 top-1/2 -translate-y-1/2 inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)]"
                    >
                      <ChevronDown
                        className={`w-4 h-4 transition-transform duration-150 ${dropdownOpen ? 'rotate-180' : ''}`}
                        aria-hidden="true"
                      />
                    </button>
                  )}
                </div>

                {dropdownOpen && products.length > 0 && (
                  <div
                    id={productListId}
                    role="listbox"
                    aria-label="Pilih produk dari katalog"
                    className="absolute left-0 right-0 mt-1 max-h-56 overflow-y-auto rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] p-1 popover-shadow z-30"
                  >
                    {matchingProducts.length === 0 ? (
                      <div className="px-3 py-2 text-[12px] text-[var(--text-muted)]">
                        Tidak ada di katalog. Lanjut ketik sebagai produk custom.
                      </div>
                    ) : (
                      matchingProducts.map((item, idx) => {
                        const isSelected = appliedProduct?.id === item.id;
                        const isHighlighted = idx === highlightedIdx;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            onMouseEnter={() => setHighlightedIdx(idx)}
                            onClick={() => applyProductTemplate(item)}
                            className={`w-full flex items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left transition-colors ${
                              isHighlighted || isSelected
                                ? 'bg-[var(--accent-tint)] text-[var(--accent-ink)]'
                                : 'text-[var(--text)] hover:bg-[var(--surface-muted)]'
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <span className="text-[13px] font-semibold truncate">{item.name}</span>
                                {isSelected && <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                              </div>
                              {item.specs && (
                                <p className="text-[11.5px] text-[var(--text-muted)] truncate mt-0.5">
                                  {item.specs}
                                </p>
                              )}
                            </div>
                            <div className="shrink-0 text-right font-mono-num leading-tight">
                              <div className="text-[12px] font-semibold text-[var(--text)]">
                                {formatRp(item.pricePerPcs)}
                              </div>
                              <div className="text-[11px] text-[var(--text-muted)]">
                                HPP {formatRp(item.totalHppPerPcs)}
                              </div>
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                )}

                {appliedProduct && (
                  <p className="mt-1 text-[12px] text-[var(--status-green-ink)]">
                    Auto-isi dari katalog ({formatRp(appliedProduct.pricePerPcs)}/pcs · HPP{' '}
                    {formatRp(appliedProduct.totalHppPerPcs)}/pcs). Tetap bisa diubah manual.
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor={orderDateId}
                  className="block text-[12px] font-medium text-[var(--text-muted)] mb-1"
                >
                  Tanggal pesanan masuk <span className="text-[var(--status-red-ink)]">*</span>
                </label>
                <input
                  id={orderDateId}
                  name="orderDate"
                  type="date"
                  required
                  value={orderDate}
                  onChange={(e) => setOrderDate(e.target.value)}
                  className="w-full h-9 px-3 text-[13px] font-mono-num bg-[var(--surface)] border border-[var(--control-border)] rounded-lg text-[var(--text)]"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor={specsId}
                  className="block text-[12px] font-medium text-[var(--text-muted)] mb-1"
                >
                  Spesifikasi produk
                </label>
                <input
                  id={specsId}
                  name="specs"
                  type="text"
                  value={specs}
                  onChange={(e) => setSpecs(e.target.value)}
                  placeholder="Akrilik 3mm, sablon 3 warna"
                  className="w-full h-9 px-3 text-[13px] bg-[var(--surface)] border border-[var(--control-border)] rounded-lg text-[var(--text)]"
                />
              </div>
            </div>
          </section>

          {/* Section 2 */}
          <section className="space-y-3">
            <h3 className="text-[13px] font-semibold text-[var(--text)]">Volume & harga jual</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label
                  htmlFor={qtyId}
                  className="block text-[12px] font-medium text-[var(--text-muted)] mb-1"
                >
                  Kuantitas (pcs)
                </label>
                <input
                  id={qtyId}
                  name="qty"
                  type="text"
                  inputMode="numeric"
                  placeholder="10"
                  value={qty > 0 ? String(qty) : ''}
                  onFocus={selectOnFocus}
                  onChange={(e) => handleNumericChange(e, setQty)}
                  className="w-full h-9 px-3 text-[13px] font-semibold font-mono-num bg-[var(--surface)] border border-[var(--control-border)] rounded-lg"
                />
              </div>

              <div>
                <label
                  htmlFor={priceId}
                  className="block text-[12px] font-medium text-[var(--text-muted)] mb-1"
                >
                  Harga satuan (Rp)
                </label>
                <input
                  id={priceId}
                  name="pricePerPcs"
                  type="text"
                  inputMode="numeric"
                  placeholder="6000"
                  value={pricePerPcs > 0 ? String(pricePerPcs) : ''}
                  onFocus={selectOnFocus}
                  onChange={(e) => handleNumericChange(e, setPricePerPcs)}
                  className="w-full h-9 px-3 text-[13px] font-semibold font-mono-num bg-[var(--surface)] border border-[var(--control-border)] rounded-lg"
                />
              </div>

              <div>
                <span className="block text-[12px] font-medium text-[var(--text-muted)] mb-1">
                  Total omzet
                </span>
                <div className="h-9 px-3 flex items-center text-[14px] font-semibold font-mono-num text-[var(--accent-ink)] bg-[var(--accent-tint)] border border-[var(--accent)]/25 rounded-lg">
                  {formatRp(totalOmzet)}
                </div>
              </div>
            </div>
          </section>

          {/* Section 3: HPP Calculator */}
          <section className="p-4 rounded-xl border border-[var(--border)] bg-[var(--canvas)] space-y-3">
            <div className="flex items-center gap-2">
              <Calculator className="w-4 h-4 text-[var(--accent-ink)]" aria-hidden="true" />
              <h3 className="text-[13px] font-semibold text-[var(--text)]">Kalkulator HPP per pcs</h3>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              <div>
                <label
                  htmlFor={hppBahanId}
                  className="block text-[12px] font-medium text-[var(--text-muted)] mb-1"
                >
                  Bahan baku
                </label>
                <input
                  id={hppBahanId}
                  name="bahanBaku"
                  type="text"
                  inputMode="numeric"
                  placeholder="0"
                  value={bahanBaku > 0 ? String(bahanBaku) : ''}
                  onFocus={selectOnFocus}
                  onChange={(e) => handleNumericChange(e, setBahanBaku)}
                  className="w-full h-8 px-2.5 text-[13px] font-mono-num bg-[var(--surface)] border border-[var(--control-border)] rounded-lg"
                />
              </div>

              <div>
                <label
                  htmlFor={hppTintaId}
                  className="block text-[12px] font-medium text-[var(--text-muted)] mb-1"
                >
                  Tinta sablon
                </label>
                <input
                  id={hppTintaId}
                  name="tintaSablon"
                  type="text"
                  inputMode="numeric"
                  placeholder="0"
                  value={tintaSablon > 0 ? String(tintaSablon) : ''}
                  onFocus={selectOnFocus}
                  onChange={(e) => handleNumericChange(e, setTintaSablon)}
                  className="w-full h-8 px-2.5 text-[13px] font-mono-num bg-[var(--surface)] border border-[var(--control-border)] rounded-lg"
                />
              </div>

              <div>
                <label
                  htmlFor={hppKerjaId}
                  className="block text-[12px] font-medium text-[var(--text-muted)] mb-1"
                >
                  Tenaga kerja
                </label>
                <input
                  id={hppKerjaId}
                  name="tenagaKerja"
                  type="text"
                  inputMode="numeric"
                  placeholder="0"
                  value={tenagaKerja > 0 ? String(tenagaKerja) : ''}
                  onFocus={selectOnFocus}
                  onChange={(e) => handleNumericChange(e, setTenagaKerja)}
                  className="w-full h-8 px-2.5 text-[13px] font-mono-num bg-[var(--surface)] border border-[var(--control-border)] rounded-lg"
                />
              </div>

              <div>
                <label
                  htmlFor={hppKemasanId}
                  className="block text-[12px] font-medium text-[var(--text-muted)] mb-1"
                >
                  Kemasan
                </label>
                <input
                  id={hppKemasanId}
                  name="kemasan"
                  type="text"
                  inputMode="numeric"
                  placeholder="0"
                  value={kemasan > 0 ? String(kemasan) : ''}
                  onFocus={selectOnFocus}
                  onChange={(e) => handleNumericChange(e, setKemasan)}
                  className="w-full h-8 px-2.5 text-[13px] font-mono-num bg-[var(--surface)] border border-[var(--control-border)] rounded-lg"
                />
              </div>

              <div>
                <label
                  htmlFor={hppOverheadId}
                  className="block text-[12px] font-medium text-[var(--text-muted)] mb-1"
                >
                  Overhead
                </label>
                <input
                  id={hppOverheadId}
                  name="overhead"
                  type="text"
                  inputMode="numeric"
                  placeholder="0"
                  value={overhead > 0 ? String(overhead) : ''}
                  onFocus={selectOnFocus}
                  onChange={(e) => handleNumericChange(e, setOverhead)}
                  className="w-full h-8 px-2.5 text-[13px] font-mono-num bg-[var(--surface)] border border-[var(--control-border)] rounded-lg"
                />
              </div>
            </div>

            <div className="p-3 bg-[var(--surface)] rounded-lg border border-[var(--border)] grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <span className="block text-[12px] text-[var(--text-muted)]">HPP per pcs</span>
                <p className="text-[13px] font-semibold font-mono-num text-[var(--text)]">
                  {formatRp(currentHpp.totalHppPerPcs)}
                </p>
              </div>
              <div>
                <span className="block text-[12px] text-[var(--text-muted)]">
                  Total HPP ({safeQty} pcs)
                </span>
                <p className="text-[13px] font-semibold font-mono-num text-[var(--text)]">
                  {formatRp(totalHppDisplay)}
                </p>
              </div>
              <div>
                <span className="block text-[12px] text-[var(--text-muted)]">Estimasi laba</span>
                <p className="text-[13px] font-semibold font-mono-num text-[var(--text)]">
                  {formatRp(profit)}
                </p>
              </div>
              <div>
                <span className="block text-[12px] text-[var(--text-muted)]">Margin</span>
                <div className="mt-0.5">
                  <span
                    className={`inline-flex items-center gap-1 px-2 h-6 rounded-md text-[12px] font-semibold font-mono-num ${getMarginBadgeClass(marginPct)}`}
                  >
                    <TrendingUp className="w-3 h-3" aria-hidden="true" />
                    {formatPercent(marginPct, 1)}
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* Section 4 */}
          <section className="space-y-3">
            <h3 className="text-[13px] font-semibold text-[var(--text)]">Status & catatan</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label
                  htmlFor={paymentStatusId}
                  className="block text-[12px] font-medium text-[var(--text-muted)] mb-1"
                >
                  Status pembayaran
                </label>
                <select
                  id={paymentStatusId}
                  name="paymentStatus"
                  value={paymentStatus}
                  onChange={(e) => setPaymentStatus(e.target.value as PaymentStatus)}
                  className="w-full h-9 px-3 text-[13px] bg-[var(--surface)] border border-[var(--control-border)] rounded-lg text-[var(--text)]"
                >
                  <option value="BELUM_LUNAS">Belum lunas</option>
                  <option value="DP">DP (uang muka)</option>
                  <option value="LUNAS">Lunas</option>
                </select>
              </div>

              {paymentStatus === 'DP' ? (
                <div>
                  <label
                    htmlFor={dpAmountId}
                    className="block text-[12px] font-medium text-[var(--text-muted)] mb-1"
                  >
                    Nominal DP (Rp)
                  </label>
                  <input
                    id={dpAmountId}
                    name="dpAmount"
                    type="text"
                    inputMode="numeric"
                    placeholder="0"
                    value={dpAmount > 0 ? String(dpAmount) : ''}
                    onFocus={selectOnFocus}
                    onChange={(e) => handleNumericChange(e, setDpAmount)}
                    className="w-full h-9 px-3 text-[13px] font-semibold font-mono-num bg-[var(--surface)] border border-[var(--control-border)] rounded-lg"
                  />
                  <p className="text-[12px] text-[var(--text-muted)] mt-1 font-mono-num">
                    Sisa: {formatRp(Math.max(0, totalOmzet - dpAmount))}
                  </p>
                </div>
              ) : (
                <div>
                  <span className="block text-[12px] font-medium text-[var(--text-muted)] mb-1">
                    Sisa piutang
                  </span>
                  <div className="h-9 px-3 flex items-center text-[13px] font-semibold font-mono-num bg-[var(--surface-muted)] text-[var(--text)] rounded-lg border border-[var(--border)]">
                    {paymentStatus === 'LUNAS' ? 'Rp 0' : formatRp(totalOmzet)}
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor={processStatusId}
                  className="block text-[12px] font-medium text-[var(--text-muted)] mb-1"
                >
                  Status produksi
                </label>
                <select
                  id={processStatusId}
                  name="processStatus"
                  value={processStatus}
                  onChange={(e) => setProcessStatus(e.target.value as ProcessStatus)}
                  className="w-full h-9 px-3 text-[13px] bg-[var(--surface)] border border-[var(--control-border)] rounded-lg text-[var(--text)]"
                >
                  <option value="ANTREAN">1. Antrean</option>
                  <option value="SETTING_DESAIN">2. Setting desain</option>
                  <option value="PROSES_CETAK">3. Proses cetak</option>
                  <option value="FINISHING">4. Finishing</option>
                  <option value="SIAP_KIRIM">5. Siap kirim</option>
                  <option value="SELESAI">6. Selesai</option>
                </select>
              </div>

              <div className="sm:col-span-3">
                <label
                  htmlFor={notesId}
                  className="block text-[12px] font-medium text-[var(--text-muted)] mb-1"
                >
                  Catatan produksi
                </label>
                <textarea
                  id={notesId}
                  name="notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Catatan pengerjaan sablon atau finishing"
                  className="w-full px-3 py-2 text-[13px] bg-[var(--surface)] border border-[var(--control-border)] rounded-lg"
                />
              </div>
            </div>
          </section>
        </form>

        {/* Footer */}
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
            form="order-form"
            disabled={saving}
            className="min-h-[38px] px-5 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[13px] font-semibold text-[var(--accent-fg)] flex items-center gap-1.5 disabled:opacity-60 transition-colors"
          >
            <Save className="w-4 h-4" aria-hidden="true" />
            <span>{saving ? 'Menyimpan...' : 'Simpan pesanan'}</span>
          </button>
        </div>
      </div>
    </dialog>
  );
}

export default function OrderFormModal() {
  const {
    isFormModalOpen,
    setIsFormModalOpen,
    editingOrder,
    createOrder,
    updateOrder,
  } = useOrders();

  if (!isFormModalOpen) return null;

  return (
    <OrderFormContent
      key={editingOrder?.id ?? 'create'}
      editingOrder={editingOrder}
      onClose={() => setIsFormModalOpen(false)}
      createOrder={createOrder}
      updateOrder={updateOrder}
    />
  );
}
