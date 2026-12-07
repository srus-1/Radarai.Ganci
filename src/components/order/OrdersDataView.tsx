'use client';

import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpToLine,
  ChevronDown,
  ChevronRight,
  FileImage,
  MessageCircle,
  Pencil,
  Trash2,
} from 'lucide-react';
import { Order, PaymentStatus, ProcessStatus } from '@/types/order';
import DataTable, { DataTableColumn } from '@/components/shared/DataTable';
import StatusChip from '@/components/shared/StatusChip';
import RowMenu, { RowMenuItem } from '@/components/shared/RowMenu';
import RowActions, { createToggleDetailMenuItem } from '@/components/shared/RowActions';
import {
  PAYMENT_STATUS_OPTIONS,
  PRODUCTION_STATUS_OPTIONS,
  needsBillingAttention,
  paymentStatusMeta,
  productionStatusMeta,
} from '@/lib/status';
import {
  buildWhatsAppUrl,
  cn,
  formatDateShort,
  formatPercent,
  formatRp,
  formatUnitQty,
} from '@/lib/utils';
import { OrderSortField } from '@/lib/orderFilters';

export type { OrderSortField };

export interface OrdersDataViewProps {
  caption: string;
  orders: Order[];
  settledOrders?: Order[];
  carryOverOrderIds?: Set<string>;
  showSettledGroup?: boolean;
  onToggleSettledGroup?: () => void;
  allQueueOrders: Order[];
  selectedOrderIds: string[];
  expandedOrderIds: string[];
  sortField?: OrderSortField | null;
  sortDirection?: 'asc' | 'desc';
  onSortColumn?: (field: OrderSortField) => void;
  cardHeaderSlot?: React.ReactNode;
  cardFooterSlot?: React.ReactNode;
  onToggleSelect: (id: string) => void;
  onToggleSelectAll: (ids: string[]) => void;
  onToggleExpand: (id: string) => void;
  onEdit: (order: Order) => void;
  onOpenDesign: (order: Order) => void;
  onPaymentChange: (order: Order, nextStatus: PaymentStatus) => void;
  onProcessChange: (order: Order, nextStatus: ProcessStatus) => void;
  onMovePriority: (orderId: string, action: 'top' | 'up' | 'down') => void;
  onSoftDelete: (order: Order) => void;
  emptySlot?: React.ReactNode;
}

export default function OrdersDataView({
  caption,
  orders,
  settledOrders = [],
  carryOverOrderIds,
  showSettledGroup = false,
  onToggleSettledGroup,
  allQueueOrders,
  selectedOrderIds,
  expandedOrderIds,
  sortField = null,
  sortDirection = 'asc',
  onSortColumn,
  cardHeaderSlot,
  cardFooterSlot,
  onToggleSelect,
  onToggleSelectAll,
  onToggleExpand,
  onEdit,
  onOpenDesign,
  onPaymentChange,
  onProcessChange,
  onMovePriority,
  onSoftDelete,
  emptySlot,
}: OrdersDataViewProps) {
  const buildRowMenuItems = (order: Order): RowMenuItem[] => {
    const idx = allQueueOrders.findIndex((o) => o.id === order.id);
    const isExpanded = expandedOrderIds.includes(order.id);
    const waBillingUrl = needsBillingAttention(order)
      ? buildWhatsAppUrl(
          order.buyerPhone,
          `Halo ${order.buyerName}, pesanan ${order.orderNumber} (${order.productName}) sudah selesai. Sisa tagihan ${formatRp(
            order.remainingPayment > 0 ? order.remainingPayment : order.omzet
          )}. Terima kasih.`
        )
      : buildWhatsAppUrl(order.buyerPhone);

    const items: RowMenuItem[] = [
      createToggleDetailMenuItem(isExpanded, () => onToggleExpand(order.id)),
      {
        id: 'edit',
        label: 'Edit pesanan',
        icon: <Pencil className="w-3.5 h-3.5" aria-hidden="true" />,
        onSelect: () => onEdit(order),
      },
      {
        id: 'design',
        label: `Buka desain (${order.designFiles?.length ?? 0})`,
        icon: <FileImage className="w-3.5 h-3.5" aria-hidden="true" />,
        onSelect: () => onOpenDesign(order),
      },
    ];

    if (waBillingUrl) {
      items.push({
        id: 'whatsapp',
        label:
          order.paymentStatus !== 'LUNAS'
            ? 'Tagih via WhatsApp'
            : 'Hubungi via WhatsApp',
        icon: <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />,
        onSelect: () => {
          window.open(waBillingUrl, '_blank', 'noopener,noreferrer');
        },
      });
    }

    if (idx > 0) {
      items.push({
        id: 'priority-top',
        label: 'Prioritas paling atas',
        icon: <ArrowUpToLine className="w-3.5 h-3.5" aria-hidden="true" />,
        onSelect: () => onMovePriority(order.id, 'top'),
      });
      items.push({
        id: 'priority-up',
        label: 'Naikkan urutan',
        icon: <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />,
        onSelect: () => onMovePriority(order.id, 'up'),
      });
    }

    if (idx >= 0 && idx < allQueueOrders.length - 1) {
      items.push({
        id: 'priority-down',
        label: 'Turunkan urutan',
        icon: <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />,
        onSelect: () => onMovePriority(order.id, 'down'),
      });
    }

    items.push({
      id: 'delete',
      label: 'Hapus pesanan',
      tone: 'danger',
      icon: <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />,
      onSelect: () => onSoftDelete(order),
    });

    return items;
  };

  const columns: DataTableColumn<Order>[] = [
    {
      key: 'pesanan',
      header: 'ID Pesanan',
      colWidth: '90px',
      priority: 'secondary',
      sortable: Boolean(onSortColumn),
      sortDirection: sortField === 'pesanan' ? sortDirection : null,
      onSort: onSortColumn ? () => onSortColumn('pesanan') : undefined,
      cellClassName: 'whitespace-nowrap',
      renderCell: (order) => (
        <span className="text-[12.5px] font-medium font-mono-num text-[var(--text-secondary)]">
          #{order.orderNumber}
        </span>
      ),
    },
    {
      key: 'customer',
      header: 'Pemesan',
      colWidth: 'auto',
      priority: 'core',
      sortable: Boolean(onSortColumn),
      sortDirection: sortField === 'customer' ? sortDirection : null,
      onSort: onSortColumn ? () => onSortColumn('customer') : undefined,
      cellClassName: 'min-w-0',
      renderCell: (order) => {
        const waUrl = buildWhatsAppUrl(order.buyerPhone);
        const isCarryOver = Boolean(carryOverOrderIds?.has(order.id));
        return (
          <div className="min-w-0 leading-tight">
            <div className="flex items-center gap-1.5 min-w-0">
              <span
                className="text-[13.5px] font-semibold text-[var(--text)] truncate"
                title={`${order.buyerName}${order.buyerPhone ? ` (${order.buyerPhone})` : ''}`}
              >
                {order.buyerName}
              </span>
              {waUrl && (
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  aria-label={`Hubungi ${order.buyerName} via WhatsApp`}
                  title={`WhatsApp: ${order.buyerPhone}`}
                  className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--status-green-bg)] text-[var(--status-green-ink)] hover:brightness-95 transition-[filter]"
                >
                  <MessageCircle className="w-3 h-3" aria-hidden="true" />
                </a>
              )}
            </div>
            <div className="mt-0.5 flex items-center gap-1.5 min-w-0 text-[11.5px] text-[var(--text-muted)]">
              <span className="font-mono-num truncate">#{order.orderNumber}</span>
              {isCarryOver && (
                <span className="inline-flex shrink-0 items-center rounded-full bg-[var(--status-amber-bg)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--status-amber-ink)]">
                  Bulan lalu
                </span>
              )}
            </div>
          </div>
        );
      },
    },
    {
      key: 'item',
      header: 'Item & Spesifikasi',
      colWidth: 'auto',
      priority: 'core',
      cellClassName: 'min-w-0',
      renderCell: (order) => (
        <div
          className="min-w-0 leading-tight"
          title={`${order.productName} · ${formatUnitQty(order.qty, 'pcs')}${order.specs ? `, ${order.specs}` : ''}`}
        >
          <div className="text-[13px] font-semibold text-[var(--text)] truncate">
            {order.productName}
          </div>
          <div className="text-[11.5px] text-[var(--text-muted)] truncate mt-0.5">
            <span className="font-mono-num font-medium text-[var(--text-secondary)]">
              {formatUnitQty(order.qty, 'pcs')}
            </span>
            {order.specs ? ` · ${order.specs}` : ''}
          </div>
        </div>
      ),
    },
    {
      key: 'orderDate',
      header: 'Tanggal Masuk',
      colWidth: '112px',
      priority: 'secondary',
      sortable: Boolean(onSortColumn),
      sortDirection: sortField === 'orderDate' ? sortDirection : null,
      onSort: onSortColumn ? () => onSortColumn('orderDate') : undefined,
      cellClassName: 'whitespace-nowrap',
      renderCell: (order) => {
        const formattedDate = formatDateShort(order.orderDate);
        const isCarryOver = Boolean(carryOverOrderIds?.has(order.id));
        return (
          <div className="leading-tight">
            <span
              className="block text-[12.5px] font-medium font-mono-num text-[var(--text-secondary)] truncate"
              title={`Tanggal pesanan masuk: ${formattedDate}`}
            >
              {formattedDate}
            </span>
            {isCarryOver && (
              <span className="mt-0.5 inline-flex items-center rounded-full bg-[var(--status-amber-bg)] px-2 py-0.5 text-[10.5px] font-semibold text-[var(--status-amber-ink)]">
                Bulan lalu
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: 'qty',
      header: 'Jumlah',
      colWidth: '74px',
      priority: 'secondary',
      sortable: Boolean(onSortColumn),
      sortDirection: sortField === 'qty' ? sortDirection : null,
      onSort: onSortColumn ? () => onSortColumn('qty') : undefined,
      cellClassName: 'whitespace-nowrap',
      renderCell: (order) => (
        <span className="text-[12.5px] font-medium font-mono-num text-[var(--text)]">
          {formatUnitQty(order.qty, 'pcs')}
        </span>
      ),
    },
    {
      key: 'omzet',
      header: 'Total Omzet',
      colWidth: '108px',
      priority: 'core',
      align: 'right',
      sortable: Boolean(onSortColumn),
      sortDirection: sortField === 'omzet' ? sortDirection : null,
      onSort: onSortColumn ? () => onSortColumn('omzet') : undefined,
      cellClassName: 'whitespace-nowrap',
      renderCell: (order) => (
        <div
          className="leading-tight"
          title={`Laba bersih: ${formatRp(order.profit)} (${formatPercent(order.marginPct, 1)})`}
        >
          <div className="text-[13px] font-semibold font-mono-num text-[var(--text)]">
            {formatRp(order.omzet)}
          </div>
          <div className="text-[11px] font-medium font-mono-num text-[var(--status-green-ink)] mt-0.5">
            Laba {formatPercent(order.marginPct, 1)}
          </div>
        </div>
      ),
    },
    {
      key: 'pembayaran',
      header: 'Pembayaran',
      colWidth: '128px',
      priority: 'core',
      cellClassName: 'whitespace-nowrap',
      renderCell: (order) => {
        const meta = paymentStatusMeta(order.paymentStatus);
        return (
          <StatusChip
            meta={meta}
            options={PAYMENT_STATUS_OPTIONS}
            listboxLabel={`Ubah status pembayaran ${order.orderNumber}`}
            ariaLabel={`Status pembayaran ${order.orderNumber}: ${meta.label}. Klik untuk ubah`}
            onSelect={(val) => onPaymentChange(order, val as PaymentStatus)}
          />
        );
      },
    },
    {
      key: 'produksi',
      header: 'Produksi',
      colWidth: '140px',
      priority: 'core',
      cellClassName: 'whitespace-nowrap',
      renderCell: (order) => {
        const meta = productionStatusMeta(order.processStatus);
        return (
          <StatusChip
            meta={meta}
            options={PRODUCTION_STATUS_OPTIONS}
            listboxLabel={`Ubah tahap produksi ${order.orderNumber}`}
            ariaLabel={`Status produksi ${order.orderNumber}: ${meta.label}. Klik untuk ubah`}
            onSelect={(val) => onProcessChange(order, val as ProcessStatus)}
          />
        );
      },
    },
    {
      key: 'aksi',
      header: 'Aksi',
      colWidth: '132px',
      priority: 'core',
      align: 'right',
      cellClassName: 'whitespace-nowrap',
      renderCell: (order) => (
        <RowActions
          itemLabel={`pesanan ${order.orderNumber}`}
          isExpanded={expandedOrderIds.includes(order.id)}
          onToggleExpand={() => onToggleExpand(order.id)}
          menuItems={buildRowMenuItems(order)}
          onDelete={() => onSoftDelete(order)}
          deleteTitle={`Hapus pesanan ${order.orderNumber}`}
        />
      ),
    },
  ];

  const renderExpanded = (order: Order) => {
    const waUrl = buildWhatsAppUrl(order.buyerPhone);
    const isCarryOver = Boolean(carryOverOrderIds?.has(order.id));
    return (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="space-y-1.5">
          <div className="text-[12px] font-semibold text-[var(--text-muted)]">
            Ringkasan pesanan & pemesan
          </div>
          <p className="text-[13px] text-[var(--text)]">
            <span className="font-medium text-[var(--text-muted)]">ID & Tgl Masuk:</span>{' '}
            <span className="font-mono-num font-semibold">#{order.orderNumber}</span> ·{' '}
            <span className="font-mono-num">{formatDateShort(order.orderDate)}</span>
            {isCarryOver && (
              <span className="ml-1.5 inline-flex items-center rounded-full bg-[var(--status-amber-bg)] px-2 py-0.5 text-[10.5px] font-semibold text-[var(--status-amber-ink)]">
                Bulan lalu
              </span>
            )}
          </p>
          <p className="text-[13px] text-[var(--text)] font-mono-num">
            <span className="font-sans font-medium text-[var(--text-muted)]">Volume & Harga:</span>{' '}
            {formatUnitQty(order.qty, 'pcs')} × {formatRp(order.pricePerPcs)} ={' '}
            <strong className="font-semibold">{formatRp(order.omzet)}</strong>
          </p>
          <p className="text-[13px] text-[var(--text)]">
            <span className="font-medium text-[var(--text-muted)]">WhatsApp:</span>{' '}
            <span className="font-mono-num">{order.buyerPhone || 'Tidak diisi'}</span>
            {waUrl && (
              <>
                {' · '}
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[var(--accent-ink)] font-semibold hover:underline"
                >
                  Chat WA
                </a>
              </>
            )}
          </p>
          <p className="text-[13px] text-[var(--text)] break-words">
            <span className="font-medium text-[var(--text-muted)]">Spesifikasi:</span>{' '}
            {order.specs || '-'}
          </p>
          {order.notes && (
            <p className="text-[13px] text-[var(--text)] break-words">
              <span className="font-medium text-[var(--text-muted)]">Catatan:</span> {order.notes}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="text-[12px] font-semibold text-[var(--text-muted)]">
            Rincian HPP & laba bersih
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[12px] font-mono-num">
            <span className="font-sans text-[var(--text-muted)]">Bahan baku/pcs</span>
            <span className="text-right font-medium">{formatRp(order.hppBreakdown.bahanBaku)}</span>
            <span className="font-sans text-[var(--text-muted)]">Tinta sablon/pcs</span>
            <span className="text-right font-medium">{formatRp(order.hppBreakdown.tintaSablon)}</span>
            <span className="font-sans text-[var(--text-muted)]">Tenaga kerja/pcs</span>
            <span className="text-right font-medium">{formatRp(order.hppBreakdown.tenagaKerja)}</span>
            <span className="font-sans text-[var(--text-muted)]">Kemasan & overhead/pcs</span>
            <span className="text-right font-medium">
              {formatRp((order.hppBreakdown.kemasan || 0) + (order.hppBreakdown.overhead || 0))}
            </span>
            <span className="font-sans font-medium text-[var(--text)] border-t border-[var(--border)] pt-1">
              Total HPP ({formatUnitQty(order.qty, 'pcs')})
            </span>
            <span className="text-right font-semibold border-t border-[var(--border)] pt-1">
              {formatRp(order.hppBreakdown.totalHpp)}
            </span>
            <span className="font-sans font-semibold text-[var(--status-green-ink)]">
              Laba bersih ({formatPercent(order.marginPct, 1)})
            </span>
            <span className="text-right font-bold text-[var(--status-green-ink)]">
              {formatRp(order.profit)}
            </span>
          </div>
        </div>

        <div className="space-y-2">
          <div className="text-[12px] font-semibold text-[var(--text-muted)]">
            Berkas desain ({order.designFiles?.length ?? 0}) & aksi cepat
          </div>
          {order.designFiles && order.designFiles.length > 0 ? (
            <ul className="space-y-1 text-[12px]">
              {order.designFiles.slice(0, 3).map((file) => (
                <li key={file.id} className="flex items-center justify-between gap-2">
                  <span className="truncate">{file.fileName}</span>
                  <span className="text-[var(--text-muted)] shrink-0">
                    {file.isReadyToPrint ? 'Siap cetak' : 'Setting'}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[12px] text-[var(--text-muted)]">Belum ada berkas terlampir.</p>
          )}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => onEdit(order)}
              className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[var(--accent)] px-3.5 text-[12px] font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors"
            >
              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Edit pesanan</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenDesign(order)}
              className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[var(--surface-muted)] px-3.5 text-[12px] font-medium text-[var(--text)] hover:brightness-95 transition-[filter]"
            >
              <FileImage className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Kelola desain</span>
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <DataTable
      caption={caption}
      primaryGroupLabel={
        settledOrders.length > 0 && onToggleSettledGroup ? 'Pesanan Belum Selesai' : undefined
      }
      primaryGroupSubtitle={
        settledOrders.length > 0 && onToggleSettledGroup
          ? 'Produksi berjalan atau menunggu pelunasan'
          : undefined
      }
      rows={orders}
      getRowId={(o) => o.id}
      columns={columns}
      fixedLayout
      compactThreshold={1080}
      expandTriggerInActions
      secondaryGroup={
        settledOrders.length > 0 && onToggleSettledGroup
          ? {
              label: 'Pesanan Sudah Selesai',
              subtitle: 'Produksi selesai dan pembayaran lunas',
              count: settledOrders.length,
              rows: settledOrders,
              isOpen: showSettledGroup,
              onToggle: onToggleSettledGroup,
              separateContainer: true,
            }
          : undefined
      }
      cardHeaderSlot={cardHeaderSlot}
      cardFooterSlot={cardFooterSlot}
      selectedIds={selectedOrderIds}
      onToggleSelect={onToggleSelect}
      onToggleSelectAll={onToggleSelectAll}
      getSelectLabel={(o) => `Pilih pesanan ${o.orderNumber}`}
      expandedIds={expandedOrderIds}
      onToggleExpand={onToggleExpand}
      renderExpandedRow={renderExpanded}
      emptySlot={emptySlot}
      renderMobileCard={(order, { isSelected, isExpanded }) => {
        const payMeta = paymentStatusMeta(order.paymentStatus);
        const prodMeta = productionStatusMeta(order.processStatus);
        const isCarryOver = Boolean(carryOverOrderIds?.has(order.id));

        return (
          <div
            className={cn(
              'rounded-[16px] bg-[var(--surface-elevated)] px-3.5 py-3 transition-colors',
              isSelected && 'bg-[var(--accent-tint)] ring-1 ring-[var(--accent-ink)]'
            )}
          >
            {/* Row 1: Checkbox + Customer + ID + Tanggal Masuk */}
            <div className="flex items-center justify-between gap-2 leading-tight">
              <div className="flex items-center gap-1.5 min-w-0">
                <label className="touch-target-44 inline-flex items-center justify-center shrink-0">
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => onToggleSelect(order.id)}
                    aria-label={`Pilih pesanan ${order.orderNumber}`}
                    className="h-4 w-4 rounded border-[var(--control-border)] accent-[var(--accent-ink)]"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => onToggleExpand(order.id)}
                  aria-expanded={isExpanded}
                  className="touch-target-44 inline-flex items-center gap-1.5 min-w-0 text-left"
                >
                  {isExpanded ? (
                    <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" aria-hidden="true" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" aria-hidden="true" />
                  )}
                  <span className="text-[13.5px] font-semibold text-[var(--text)] truncate">
                    {order.buyerName}
                  </span>
                  <span className="text-[12px] font-medium font-mono-num text-[var(--text-muted)] shrink-0">
                    #{order.orderNumber}
                  </span>
                </button>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {isCarryOver && (
                  <span className="inline-flex items-center rounded-full bg-[var(--status-amber-bg)] px-2 py-0.5 text-[10.5px] font-semibold text-[var(--status-amber-ink)]">
                    Bulan lalu
                  </span>
                )}
                <span className="text-[12px] font-medium font-mono-num text-[var(--text-muted)]">
                  {formatDateShort(order.orderDate)}
                </span>
              </div>
            </div>

            {/* Row 2: Product · qty + Omzet */}
            <div className="mt-1.5 flex items-center justify-between gap-2 text-[13px] leading-tight">
              <span className="text-[var(--text)] truncate min-w-0">
                {order.productName}{' '}
                <span className="text-[var(--text-muted)] font-mono-num">
                  · {formatUnitQty(order.qty, 'pcs')}
                </span>
              </span>
              <span className="font-semibold font-mono-num text-[var(--text)] shrink-0">
                {formatRp(order.omzet)}
              </span>
            </div>

            {/* Row 3: Referensi pill badges + Overflow */}
            <div className="mt-2.5 flex items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                <StatusChip
                  meta={payMeta}
                  options={PAYMENT_STATUS_OPTIONS}
                  ariaLabel={`Status pembayaran ${order.orderNumber}: ${payMeta.label}`}
                  onSelect={(val) => onPaymentChange(order, val as PaymentStatus)}
                />
                <StatusChip
                  meta={prodMeta}
                  options={PRODUCTION_STATUS_OPTIONS}
                  ariaLabel={`Status produksi ${order.orderNumber}: ${prodMeta.label}`}
                  onSelect={(val) => onProcessChange(order, val as ProcessStatus)}
                />
              </div>

              <RowMenu
                items={buildRowMenuItems(order)}
                ariaLabel={`Lainnya untuk pesanan ${order.orderNumber}`}
              />
            </div>

            {isExpanded && (
              <div className="mt-3 pt-3 border-t border-[var(--border)]">
                {renderExpanded(order)}
              </div>
            )}
          </div>
        );
      }}
    />
  );
}
