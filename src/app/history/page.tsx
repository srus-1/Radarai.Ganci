'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { FileImage, MessageCircle } from 'lucide-react';
import { getOrderMonth, useOrders } from '@/context/OrderContext';
import { Order, PaymentStatus } from '@/types/order';
import PageHeader from '@/components/shared/PageHeader';
import PeriodPicker from '@/components/shared/PeriodPicker';
import KpiStrip, { KpiStripItem } from '@/components/shared/KpiStrip';
import Toolbar from '@/components/shared/Toolbar';
import DataTable, { DataTableColumn } from '@/components/shared/DataTable';
import StatusChip from '@/components/shared/StatusChip';
import { RowMenuItem } from '@/components/shared/RowMenu';
import RowActions from '@/components/shared/RowActions';
import ExportMenuButton from '@/components/shared/ExportMenuButton';
import {
  EmptyState,
  ErrorState,
  SkeletonKpiStrip,
  SkeletonTable,
} from '@/components/shared/StateViews';
import { useToast } from '@/components/shared/ToastProvider';
import {
  PAYMENT_STATUS_OPTIONS,
  getPaymentSettlementSummary,
  isOrderUnpaid,
  paymentStatusMeta,
} from '@/lib/status';
import {
  buildWhatsAppUrl,
  cn,
  formatDateShort,
  formatMonthLabel,
  formatNumberId,
  formatPercent,
  formatRp,
  formatUnitQty,
} from '@/lib/utils';
import {
  downloadCSVFile,
  downloadExcelFile,
  exportOrdersToCSV,
  exportOrdersToExcel,
  exportOrdersToPDF,
} from '@/lib/csvExport';

export default function HistoryPage() {
  const {
    orders,
    loading,
    fetchError,
    refreshOrders,
    setActiveDrawerOrder,
    updatePaymentStatus,
    selectedMonth,
    setSelectedMonth,
    availableMonths = [],
  } = useOrders();
  const { showToast } = useToast();

  const [searchTerm, setSearchTerm] = useState<string>('');
  const [onlyUnpaid, setOnlyUnpaid] = useState<boolean>(false);
  const [showAllMonths, setShowAllMonths] = useState<boolean>(false);
  const [expandedIds, setExpandedIds] = useState<string[]>([]);

  const effectivePeriod = showAllMonths ? 'ALL' : selectedMonth;

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const completedOrders = useMemo(
    () => orders.filter((o) => o.processStatus === 'SELESAI'),
    [orders]
  );

  const displayMonths = useMemo(() => {
    const set = new Set<string>();
    if (selectedMonth && selectedMonth !== 'ALL') set.add(selectedMonth);
    availableMonths.forEach((m) => {
      if (m && m !== 'ALL') set.add(m);
    });
    completedOrders.forEach((o) => {
      const m = getOrderMonth(o);
      if (m) set.add(m);
    });
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [availableMonths, completedOrders, selectedMonth]);

  const handlePeriodChange = (nextMonth: string) => {
    if (nextMonth === 'ALL') {
      setShowAllMonths(true);
    } else {
      setShowAllMonths(false);
      setSelectedMonth(nextMonth);
    }
  };

  const periodCompletedOrders = useMemo(() => {
    if (!effectivePeriod || effectivePeriod === 'ALL') return completedOrders;
    return completedOrders.filter((o) => getOrderMonth(o) === effectivePeriod);
  }, [completedOrders, effectivePeriod]);

  const unpaidInPeriodCount = useMemo(
    () => periodCompletedOrders.filter((o) => isOrderUnpaid(o)).length,
    [periodCompletedOrders]
  );

  const filteredHistory = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return periodCompletedOrders.filter((order) => {
      if (onlyUnpaid && !isOrderUnpaid(order)) return false;

      if (q) {
        const match = `${order.orderNumber} ${order.buyerName} ${order.buyerPhone} ${order.productName} ${order.specs}`
          .toLowerCase()
          .includes(q);
        if (!match) return false;
      }

      return true;
    });
  }, [periodCompletedOrders, onlyUnpaid, searchTerm]);

  const totals = useMemo(() => {
    const pcs = periodCompletedOrders.reduce((sum, o) => sum + o.qty, 0);
    const omzet = periodCompletedOrders.reduce((sum, o) => sum + o.omzet, 0);
    const profit = periodCompletedOrders.reduce((sum, o) => sum + o.profit, 0);
    const hpp = periodCompletedOrders.reduce((sum, o) => sum + o.hppBreakdown.totalHpp, 0);
    const blendedMarginPct =
      omzet > 0 ? Math.round(((profit / omzet) * 100) * 10) / 10 : 0;
    const settlement = getPaymentSettlementSummary(periodCompletedOrders);

    return { pcs, omzet, profit, hpp, blendedMarginPct, settlement };
  }, [periodCompletedOrders]);

  const kpiItems: KpiStripItem[] = useMemo(() => {
    const { pcs, omzet, profit, hpp, blendedMarginPct, settlement } = totals;
    return [
      {
        id: 'history-completed-count',
        label: 'Pesanan Selesai',
        value: formatNumberId(periodCompletedOrders.length),
        supportingText: `${formatUnitQty(pcs, 'pcs')} terkirim`,
      },
      {
        id: 'history-omzet',
        label: 'Omzet Selesai',
        value: formatRp(omzet),
        supportingText: `Total HPP ${formatRp(hpp)}`,
      },
      {
        id: 'history-profit',
        label: 'Laba Terealisasi',
        tone: 'green',
        value: formatRp(profit),
        supportingText: `Margin gabungan ${formatPercent(blendedMarginPct)}`,
      },
      {
        id: 'history-settlement',
        label: 'Pelunasan',
        primary: settlement.unpaidOrdersCount > 0,
        tone: settlement.unpaidOrdersCount > 0 ? 'red' : 'default',
        value: `Terbayar ${formatPercent(settlement.collectedPct, 0)}`,
        supportingText:
          settlement.unpaidOrdersCount > 0
            ? `Piutang ${formatRp(settlement.receivableAmount)} (${settlement.unpaidOrdersCount} pesanan)`
            : 'Semua pesanan periode ini lunas',
      },
    ];
  }, [totals, periodCompletedOrders.length]);

  const handlePaymentChange = async (order: Order, nextStatus: PaymentStatus) => {
    const prevStatus = order.paymentStatus;
    if (prevStatus === nextStatus) return;

    try {
      await updatePaymentStatus(order.id, nextStatus);
      const nextLabel = paymentStatusMeta(nextStatus).label;
      showToast({
        message: `Pembayaran ${order.orderNumber} diubah menjadi ${nextLabel}`,
        tone: 'success',
        onUndo: async () => {
          await updatePaymentStatus(order.id, prevStatus);
        },
      });
    } catch {
      showToast({
        message: `Gagal memperbarui status pembayaran ${order.orderNumber}`,
        tone: 'error',
      });
    }
  };

  const buildBillingReminderUrl = (order: Order): string | null =>
    buildWhatsAppUrl(
      order.buyerPhone,
      `Halo ${order.buyerName}, berikut pengingat pembayaran pesanan ${order.orderNumber} (${order.productName}) sebesar ${formatRp(
        order.remainingPayment > 0 ? order.remainingPayment : order.omzet
      )}. Terima kasih.`
    );

  const buildHistoryRowMenu = (order: Order): RowMenuItem[] => {
    const unpaid = isOrderUnpaid(order);
    const waUrl = unpaid ? buildBillingReminderUrl(order) : buildWhatsAppUrl(order.buyerPhone);

    const items: RowMenuItem[] = [
      {
        id: 'design',
        label: `Buka desain (${order.designFiles?.length ?? 0})`,
        icon: <FileImage className="w-3.5 h-3.5" aria-hidden="true" />,
        onSelect: () => setActiveDrawerOrder(order),
      },
    ];

    if (waUrl) {
      items.push({
        id: 'wa',
        label: unpaid ? 'Tagih via WhatsApp' : 'Hubungi via WhatsApp',
        icon: <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />,
        onSelect: () => window.open(waUrl, '_blank', 'noopener,noreferrer'),
      });
    }

    return items;
  };

  const columns: DataTableColumn<Order>[] = [
    {
      key: 'order',
      header: 'ID Pesanan',
      colWidth: '112px',
      priority: 'secondary',
      cellClassName: 'whitespace-nowrap',
      renderCell: (order) => (
        <div className="leading-tight">
          <div className="font-medium text-[12.5px] font-mono-num text-[var(--text)]">
            #{order.orderNumber}
          </div>
          <div className="text-[11.5px] font-mono-num text-[var(--text-muted)] mt-0.5">
            {formatDateShort(order.orderDate)}
          </div>
        </div>
      ),
    },
    {
      key: 'customer',
      header: 'Pemesan',
      colWidth: 'auto',
      priority: 'core',
      cellClassName: 'min-w-0',
      renderCell: (order) => {
        const waUrl = buildWhatsAppUrl(order.buyerPhone);
        return (
          <div className="min-w-0 leading-tight">
            <div className="flex items-center gap-1.5 min-w-0">
              <span
                className="font-semibold text-[13.5px] text-[var(--text)] truncate"
                title={order.buyerName}
              >
                {order.buyerName}
              </span>
              {waUrl && (
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={order.buyerPhone}
                  aria-label={`Hubungi ${order.buyerName} via WhatsApp`}
                  className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--status-green-bg)] text-[var(--status-green-ink)] hover:brightness-95 transition-[filter]"
                >
                  <MessageCircle className="w-3 h-3" aria-hidden="true" />
                </a>
              )}
            </div>
            <div className="text-[11.5px] font-mono-num text-[var(--text-muted)] mt-0.5 truncate">
              #{order.orderNumber} · {formatDateShort(order.orderDate)}
            </div>
          </div>
        );
      },
    },
    {
      key: 'product',
      header: 'Item & Spesifikasi',
      colWidth: 'auto',
      priority: 'core',
      cellClassName: 'min-w-0',
      renderCell: (order) => {
        const combined = order.specs ? `${order.productName} · ${order.specs}` : order.productName;
        return (
          <div className="min-w-0 leading-tight" title={combined}>
            <div className="font-semibold text-[13px] text-[var(--text)] truncate">
              {order.productName}
            </div>
            <div className="text-[11.5px] text-[var(--text-muted)] truncate mt-0.5">
              <span className="font-mono-num font-medium text-[var(--text-secondary)]">
                {formatUnitQty(order.qty, 'pcs')}
              </span>
              {order.specs ? ` · ${order.specs}` : ''}
            </div>
          </div>
        );
      },
    },
    {
      key: 'qty',
      header: 'Jumlah',
      colWidth: '82px',
      priority: 'secondary',
      cellClassName: 'whitespace-nowrap',
      renderCell: (order) => (
        <span className="font-medium text-[12.5px] font-mono-num text-[var(--text)]">
          {formatUnitQty(order.qty, 'pcs')}
        </span>
      ),
    },
    {
      key: 'omzet',
      header: 'Omzet',
      colWidth: '116px',
      priority: 'core',
      align: 'right',
      cellClassName: 'whitespace-nowrap',
      renderCell: (order) => (
        <span className="font-semibold text-[13px] font-mono-num text-[var(--text)]">
          {formatRp(order.omzet)}
        </span>
      ),
    },
    {
      key: 'profit',
      header: 'Laba',
      colWidth: '116px',
      priority: 'secondary',
      align: 'right',
      cellClassName: 'whitespace-nowrap',
      renderCell: (order) => (
        <div className="leading-tight">
          <div className="font-semibold text-[13px] font-mono-num text-[var(--text)]">
            {formatRp(order.profit)}
          </div>
          <div className="text-[11px] font-medium font-mono-num text-[var(--status-green-ink)] mt-0.5">
            {formatPercent(order.marginPct)}
          </div>
        </div>
      ),
    },
    {
      key: 'payment',
      header: 'Pembayaran',
      colWidth: '132px',
      priority: 'core',
      cellClassName: 'whitespace-nowrap',
      renderCell: (order) => {
        const meta = paymentStatusMeta(order.paymentStatus);
        return (
          <StatusChip
            meta={meta}
            options={PAYMENT_STATUS_OPTIONS}
            listboxLabel={`Ubah pembayaran ${order.orderNumber}`}
            ariaLabel={`Status pembayaran ${order.orderNumber}: ${meta.label}`}
            onSelect={(val) => void handlePaymentChange(order, val as PaymentStatus)}
          />
        );
      },
    },
    {
      key: 'actions',
      header: 'Aksi',
      colWidth: '96px',
      priority: 'core',
      align: 'right',
      cellClassName: 'whitespace-nowrap',
      renderCell: (order) => (
        <RowActions
          itemLabel={`pesanan ${order.orderNumber}`}
          isExpanded={expandedIds.includes(order.id)}
          onToggleExpand={() => toggleExpand(order.id)}
          menuItems={buildHistoryRowMenu(order)}
        />
      ),
    },
  ];

  const renderExpanded = (order: Order) => (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
      <div className="space-y-1">
        <div className="text-[12px] font-semibold text-[var(--text-muted)]">Detail Pesanan</div>
        <p className="text-[13px] font-mono-num">
          #{order.orderNumber} · {formatDateShort(order.orderDate)}
        </p>
        <p className="text-[13px]">
          <span className="text-[var(--text-muted)]">Produk:</span> {order.productName} ({formatUnitQty(order.qty, 'pcs')})
        </p>
        <p className="text-[13px]">
          <span className="text-[var(--text-muted)]">Spesifikasi:</span> {order.specs || '-'}
        </p>
      </div>
      <div className="space-y-1 font-mono-num text-[13px]">
        <div className="font-sans text-[12px] font-semibold text-[var(--text-muted)]">Ringkasan Keuangan</div>
        <p>Omzet: <strong className="font-semibold">{formatRp(order.omzet)}</strong></p>
        <p className="text-[var(--text-muted)]">Total HPP: {formatRp(order.hppBreakdown.totalHpp)}</p>
        <p className="text-[var(--status-green-ink)] font-semibold">
          Laba: {formatRp(order.profit)} ({formatPercent(order.marginPct)})
        </p>
      </div>
      <div className="space-y-2">
        <div className="text-[12px] font-semibold text-[var(--text-muted)]">Berkas & Komunikasi</div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveDrawerOrder(order)}
            className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[var(--surface-muted)] px-3.5 text-[12px] font-medium text-[var(--text)] hover:brightness-95"
          >
            <FileImage className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Berkas desain ({order.designFiles?.length ?? 0})</span>
          </button>
          {buildWhatsAppUrl(order.buyerPhone) && (
            <a
              href={buildWhatsAppUrl(order.buyerPhone) || '#'}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[var(--accent)] px-3.5 text-[12px] font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
            >
              <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Chat WhatsApp</span>
            </a>
          )}
        </div>
      </div>
    </div>
  );

  const headerSummary = loading
    ? 'Memuat arsip pesanan selesai...'
    : `${periodCompletedOrders.length} pesanan selesai · ${unpaidInPeriodCount} belum lunas`;

  let unpaidBadgeClass = 'bg-[var(--surface-elevated)] text-[var(--text-muted)]';
  if (onlyUnpaid) {
    unpaidBadgeClass = 'bg-black/10 text-[var(--badge-orange-fg)]';
  } else if (unpaidInPeriodCount > 0) {
    unpaidBadgeClass = 'bg-[var(--badge-orange-bg)] text-[var(--badge-orange-fg)]';
  }

  return (
    <div>
      <PageHeader
        title="Riwayat & Arsip"
        summary={headerSummary}
        actions={
          <>
            <PeriodPicker
              id="history-month-select"
              label="Periode"
              value={effectivePeriod}
              onChange={handlePeriodChange}
              months={displayMonths}
              includeAllOption
              allLabel="Semua bulan"
            />
            <ExportMenuButton
              label="Unduh laporan"
              ariaLabel="Unduh CSV, Excel, atau PDF Riwayat Pesanan"
              onExportExcel={() => {
                const excelContent = exportOrdersToExcel(
                  filteredHistory,
                  `Arsip Selesai (${formatMonthLabel(effectivePeriod)})`
                );
                downloadExcelFile(
                  `eganci-riwayat-owner-${effectivePeriod || 'all'}.xls`,
                  excelContent
                );
              }}
              onExportPDF={() => {
                exportOrdersToPDF(
                  filteredHistory,
                  'Laporan Arsip Pesanan Selesai Owner',
                  `Periode: ${formatMonthLabel(effectivePeriod)}`
                );
              }}
              onExportCSV={() => {
                const csvContent = exportOrdersToCSV(filteredHistory);
                downloadCSVFile(
                  `eganci-history-orders-ml-${effectivePeriod || 'all'}.csv`,
                  csvContent
                );
              }}
            />
          </>
        }
      />

      {loading ? (
        <>
          <SkeletonKpiStrip count={4} />
          <SkeletonTable rows={6} />
        </>
      ) : fetchError ? (
        <ErrorState message={fetchError} onRetry={() => void refreshOrders()} />
      ) : (
        <>
          <KpiStrip items={kpiItems} />

          {completedOrders.length === 0 ? (
            <EmptyState
              variant="empty-data"
              title="Belum ada pesanan selesai"
              description="Pesanan yang sudah ditandai selesai di antrean produksi akan tercatat otomatis di sini."
            />
          ) : periodCompletedOrders.length === 0 ? (
            <EmptyState
              variant="empty-period"
              periodLabel={formatMonthLabel(effectivePeriod)}
            />
          ) : (
            <DataTable
              caption="Daftar pesanan selesai dan status pelunasannya"
              rows={filteredHistory}
              getRowId={(order) => order.id}
              columns={columns}
              fixedLayout
              compactThreshold={1020}
              expandTriggerInActions
              expandedIds={expandedIds}
              onToggleExpand={toggleExpand}
              renderExpandedRow={renderExpanded}
              cardHeaderSlot={
                <Toolbar
                  embeddedInCard
                  filterChips={
                    <button
                      type="button"
                      aria-pressed={onlyUnpaid}
                      onClick={() => setOnlyUnpaid((prev) => !prev)}
                      className={cn(
                        'inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-[13px] font-semibold transition-colors',
                        onlyUnpaid
                          ? 'bg-[var(--badge-orange-bg)] text-[var(--badge-orange-fg)]'
                          : 'bg-[var(--surface-muted)] text-[var(--text)] hover:brightness-95'
                      )}
                    >
                      <span>Belum lunas</span>
                      <span
                        className={cn(
                          'inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[11px] font-bold font-mono-num',
                          unpaidBadgeClass
                        )}
                      >
                        {unpaidInPeriodCount}
                      </span>
                    </button>
                  }
                  searchValue={searchTerm}
                  onSearchChange={setSearchTerm}
                  searchLabel="Cari arsip pesanan"
                  searchPlaceholder="Cari ID, pelanggan, atau produk"
                />
              }
              emptySlot={
                <EmptyState
                  variant="empty-filter"
                  onResetFilter={() => {
                    setSearchTerm('');
                    setOnlyUnpaid(false);
                  }}
                />
              }
              renderMobileCard={(order, { isExpanded }) => {
                const payMeta = paymentStatusMeta(order.paymentStatus);
                const unpaid = isOrderUnpaid(order);
                const fileCount = order.designFiles?.length || 0;
                const waUrl = buildWhatsAppUrl(order.buyerPhone);
                const tagihUrl = unpaid ? buildBillingReminderUrl(order) : null;

                return (
                  <article className="rounded-[16px] bg-[var(--surface-elevated)] px-3.5 py-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => toggleExpand(order.id)}
                        aria-expanded={isExpanded}
                        className="min-w-0 truncate text-left text-[13px]"
                      >
                        <span className="font-semibold font-mono-num text-[var(--text)]">
                          {order.orderNumber}
                        </span>
                        <span className="text-[var(--text-muted)]"> · </span>
                        <span className="font-semibold text-[var(--text)]">{order.buyerName}</span>
                      </button>
                      <StatusChip
                        meta={payMeta}
                        options={PAYMENT_STATUS_OPTIONS}
                        ariaLabel={`Status pembayaran ${order.orderNumber}: ${payMeta.label}`}
                        onSelect={(val) => void handlePaymentChange(order, val as PaymentStatus)}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[12px]">
                      <span className="text-[var(--text-muted)] truncate">
                        {order.productName} · {formatUnitQty(order.qty, 'pcs')}
                      </span>
                      <span className="font-semibold font-mono-num text-[var(--text)] shrink-0">
                        {formatRp(order.omzet)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-0.5 text-[12px] text-[var(--text-muted)]">
                      <span className="font-mono-num truncate">
                        {formatDateShort(order.orderDate)} · Laba {formatRp(order.profit)} (
                        {formatPercent(order.marginPct)})
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        {unpaid && tagihUrl ? (
                          <a
                            href={tagihUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Tagih pembayaran ${order.orderNumber} via WhatsApp`}
                            className="touch-target-44 inline-flex min-h-[26px] items-center rounded-full bg-[var(--badge-orange-bg)] px-2.5 text-[11.5px] font-semibold text-[var(--badge-orange-fg)]"
                          >
                            Tagih
                          </a>
                        ) : waUrl ? (
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Hubungi ${order.buyerName} via WhatsApp`}
                            className="touch-target-44 inline-flex h-7 w-7 items-center justify-center rounded-full bg-[var(--surface-muted)] text-[var(--text)]"
                          >
                            <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          </a>
                        ) : null}

                        {fileCount > 0 && (
                          <button
                            type="button"
                            onClick={() => setActiveDrawerOrder(order)}
                            aria-label={`Buka berkas desain ${order.orderNumber} (${fileCount} berkas)`}
                            className="touch-target-44 inline-flex h-7 items-center gap-1 rounded-full bg-[var(--surface-muted)] px-2.5 text-[12px] font-medium font-mono-num text-[var(--text)]"
                          >
                            <FileImage className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{fileCount}</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="pt-2.5 border-t border-[var(--border)]">
                        {renderExpanded(order)}
                      </div>
                    )}
                  </article>
                );
              }}
            />
          )}

          {completedOrders.length === 0 && !loading && (
            <div className="mt-3 text-center">
              <Link
                href="/order"
                className="text-[13px] font-semibold text-[var(--accent-ink)] hover:underline"
              >
                Buka Antrean Pesanan
              </Link>
            </div>
          )}
        </>
      )}
    </div>
  );
}
