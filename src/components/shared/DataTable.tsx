'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronDown, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useSidebar } from '@/context/SidebarContext';

export interface DataTableColumn<T> {
  key: string;
  header: React.ReactNode;
  align?: 'left' | 'right' | 'center';
  colWidth?: string;
  priority?: 'core' | 'secondary';
  sortable?: boolean;
  sortDirection?: 'asc' | 'desc' | null;
  onSort?: () => void;
  headerClassName?: string;
  cellClassName?: string;
  renderCell: (row: T) => React.ReactNode;
}

function getAriaSortValue(col: Pick<DataTableColumn<unknown>, 'sortable' | 'sortDirection'>) {
  if (!col.sortable) return undefined;
  if (col.sortDirection === 'asc') return 'ascending' as const;
  if (col.sortDirection === 'desc') return 'descending' as const;
  return 'none' as const;
}

function computeMinTableWidth(
  visibleColumns: Pick<DataTableColumn<unknown>, 'colWidth'>[],
  hasLeadCol: boolean,
  leadColWidth: string
): number {
  const leadPx = hasLeadCol ? parseInt(leadColWidth, 10) || 38 : 0;
  return visibleColumns.reduce((total, col) => {
    if (col.colWidth && col.colWidth !== 'auto') {
      const parsed = parseInt(col.colWidth, 10);
      if (Number.isFinite(parsed) && parsed > 0) {
        return total + parsed;
      }
    }
    return total + 140;
  }, leadPx);
}

function getRowSurfaceClass(isSelected: boolean, isOddStrip: boolean): string {
  if (isSelected) return 'bg-[var(--accent-tint)]';
  if (isOddStrip) return 'bg-[var(--surface-row-odd)]';
  return 'bg-transparent group-hover/row:bg-[var(--surface-muted)]/60';
}

export interface DataTableSecondaryGroup<T> {
  label: string;
  subtitle?: string;
  count: number;
  rows: T[];
  isOpen: boolean;
  onToggle: () => void;
  separateContainer?: boolean;
  getRowClassName?: (row: T) => string;
}

export interface DataTableProps<T> {
  caption: string;
  primaryGroupLabel?: string;
  primaryGroupSubtitle?: string;
  rows: T[];
  getRowId: (row: T) => string;
  columns: DataTableColumn<T>[];
  fixedLayout?: boolean;
  compactThreshold?: number;
  expandTriggerInActions?: boolean;
  secondaryGroup?: DataTableSecondaryGroup<T>;
  primaryEmptyMessage?: string;
  cardHeaderSlot?: React.ReactNode;
  cardFooterSlot?: React.ReactNode;
  selectedIds?: string[];
  onToggleSelect?: (id: string) => void;
  onToggleSelectAll?: (rowIds: string[]) => void;
  getSelectLabel?: (row: T) => string;
  expandedIds?: string[];
  onToggleExpand?: (id: string) => void;
  renderExpandedRow?: (row: T) => React.ReactNode;
  getRowClassName?: (row: T) => string;
  renderMobileCard?: (row: T, meta: { isSelected: boolean; isExpanded: boolean }) => React.ReactNode;
  stickyHeader?: boolean;
  emptySlot?: React.ReactNode;
  className?: string;
}

export default function DataTable<T>({
  caption,
  primaryGroupLabel,
  primaryGroupSubtitle,
  rows,
  getRowId,
  columns,
  fixedLayout = false,
  compactThreshold = 980,
  expandTriggerInActions = false,
  secondaryGroup,
  primaryEmptyMessage = 'Semua pekerjaan produksi aktif dan penagihan sudah selesai.',
  cardHeaderSlot,
  cardFooterSlot,
  selectedIds,
  onToggleSelect,
  onToggleSelectAll,
  getSelectLabel,
  expandedIds,
  onToggleExpand,
  renderExpandedRow,
  getRowClassName,
  renderMobileCard,
  stickyHeader = false,
  emptySlot,
  className,
}: DataTableProps<T>) {
  const { isCollapsed } = useSidebar();
  const containerRef = useRef<HTMLDivElement>(null);
  const [isNarrowContainer, setIsNarrowContainer] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;

    const update = (width: number) => {
      setIsNarrowContainer(width > 0 && width < compactThreshold);
    };

    update(el.getBoundingClientRect().width);
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        update(entry.contentRect.width);
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [compactThreshold]);

  // Automatically trim secondary columns whenever sidebar is expanded OR container is narrow
  const hideSecondaryColumns = !isCollapsed || isNarrowContainer;
  const visibleColumns = hideSecondaryColumns
    ? columns.filter((col) => col.priority !== 'secondary')
    : columns;

  const secondaryRows = secondaryGroup ? secondaryGroup.rows : [];
  if (rows.length === 0 && secondaryRows.length === 0 && emptySlot) {
    return (
      <div
        ref={containerRef}
        className={cn(
          cardHeaderSlot || cardFooterSlot
            ? 'rounded-[20px] bg-[var(--surface)] p-4 sm:p-6 min-w-0 overflow-hidden'
            : 'min-w-0',
          className
        )}
      >
        {cardHeaderSlot}
        <div className={cardHeaderSlot ? 'py-2' : undefined}>{emptySlot}</div>
        {cardFooterSlot}
      </div>
    );
  }

  const allRowIds = [
    ...rows.map(getRowId),
    ...(secondaryGroup ? secondaryRows.map(getRowId) : []),
  ];
  const hasSelection = Boolean(onToggleSelect && selectedIds);
  const hasExpand = Boolean(onToggleExpand && renderExpandedRow);
  const showLeadExpand = hasExpand && !expandTriggerInActions;
  const hasLeadCol = hasSelection || showLeadExpand;
  const leadColWidth = hasSelection && showLeadExpand ? '54px' : '38px';

  const totalColSpan = visibleColumns.length + (hasLeadCol ? 1 : 0);
  const isSplitContainers = Boolean(secondaryGroup?.separateContainer);
  const fixedTableStyle = fixedLayout
    ? { minWidth: `${computeMinTableWidth(visibleColumns, hasLeadCol, leadColWidth)}px` }
    : undefined;

  const renderColGroup = () =>
    fixedLayout ? (
      <colgroup>
        {hasLeadCol && <col style={{ width: leadColWidth }} />}
        {visibleColumns.map((col) => (
          <col
            key={col.key}
            style={
              col.colWidth && col.colWidth !== 'auto'
                ? { width: col.colWidth }
                : undefined
            }
          />
        ))}
      </colgroup>
    ) : null;

  const renderTableHead = (subsetRowIds?: string[]) => {
    const targetIds = subsetRowIds ?? allRowIds;
    const subsetAllSelected =
      hasSelection && targetIds.length > 0 && targetIds.every((id) => selectedIds?.includes(id));

    return (
      <thead className={cn(stickyHeader && 'sticky top-0 z-10 bg-[var(--surface)]')}>
        <tr>
          {hasLeadCol && (
            <th
              scope="col"
              className="py-2 pl-3 pr-1 align-middle"
              style={{ width: leadColWidth }}
            >
              {hasSelection && onToggleSelectAll ? (
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    checked={subsetAllSelected}
                    onChange={() => onToggleSelectAll(targetIds)}
                    aria-label={subsetAllSelected ? 'Batalkan pilih semua' : 'Pilih semua'}
                    className="h-4 w-4 rounded border-[var(--control-border)] accent-[var(--accent-ink)]"
                  />
                </div>
              ) : (
                <span className="visually-hidden">Rincian</span>
              )}
            </th>
          )}
          {visibleColumns.map((col) => {
            const ariaSortValue = getAriaSortValue(col);

            return (
              <th
                key={col.key}
                scope="col"
                aria-sort={ariaSortValue}
                className={cn(
                  'py-2 pb-3 px-2.5 text-[12.5px] font-medium text-[var(--text-secondary)] whitespace-nowrap overflow-hidden',
                  !hasLeadCol && 'first:pl-4',
                  'last:pr-4',
                  col.align === 'right' && 'text-right',
                  col.align === 'center' && 'text-center',
                  col.headerClassName
                )}
              >
                {col.sortable && col.onSort ? (
                  <button
                    type="button"
                    onClick={col.onSort}
                    className={cn(
                      'group/sort inline-flex items-center gap-1 rounded-md px-1 -mx-1 py-0.5 text-[12.5px] font-medium transition-colors hover:text-[var(--text)]',
                      col.sortDirection ? 'text-[var(--accent-ink)] font-semibold' : 'text-[var(--text-secondary)]',
                      col.align === 'right' && 'ml-auto'
                    )}
                  >
                    <span>{col.header}</span>
                    {col.sortDirection === 'asc' ? (
                      <ArrowUp className="w-3.5 h-3.5 text-[var(--accent-ink)] shrink-0" aria-hidden="true" />
                    ) : col.sortDirection === 'desc' ? (
                      <ArrowDown className="w-3.5 h-3.5 text-[var(--accent-ink)] shrink-0" aria-hidden="true" />
                    ) : (
                      <ArrowUpDown
                        className="w-3.5 h-3.5 opacity-55 group-hover/sort:opacity-100 transition-opacity shrink-0"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                ) : (
                  col.header
                )}
              </th>
            );
          })}
        </tr>
      </thead>
    );
  };

  const renderDesktopRow = (row: T, rowIdx: number, isSettledRow = false) => {
    const id = getRowId(row);
    const isSelected = Boolean(selectedIds?.includes(id));
    const isExpanded = Boolean(expandedIds?.includes(id));
    const isOddStrip = rowIdx % 2 === 0;
    const customRowCls = isSettledRow
      ? secondaryGroup?.getRowClassName?.(row)
      : getRowClassName?.(row);

    const rowSurfaceCls = getRowSurfaceClass(isSelected, isOddStrip);

    return (
      <React.Fragment key={id}>
        <tr
          className={cn(
            'group/row h-[52px] transition-colors duration-150',
            customRowCls
          )}
        >
          {hasLeadCol && (
            <td
              className={cn(
                'py-2.5 pl-3 pr-1 align-middle rounded-l-[12px] transition-colors duration-150',
                rowSurfaceCls
              )}
              style={{ width: leadColWidth }}
            >
              <div className="flex items-center gap-1">
                {hasSelection && onToggleSelect && (
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => onToggleSelect(id)}
                    aria-label={getSelectLabel ? getSelectLabel(row) : `Pilih baris ${id}`}
                    className="h-4 w-4 shrink-0 rounded border-[var(--control-border)] accent-[var(--accent-ink)]"
                  />
                )}
                {showLeadExpand && onToggleExpand && (
                  <button
                    type="button"
                    onClick={() => onToggleExpand(id)}
                    aria-expanded={isExpanded}
                    aria-label={isExpanded ? 'Tutup rincian baris' : 'Buka rincian baris'}
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--surface-elevated)] text-[var(--text)] hover:brightness-95 transition-[filter]"
                  >
                    {isExpanded ? (
                      <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                  </button>
                )}
              </div>
            </td>
          )}

          {visibleColumns.map((col, colIdx) => {
            const isFirstCell = !hasLeadCol && colIdx === 0;
            const isLastCell = colIdx === visibleColumns.length - 1;
            return (
              <td
                key={col.key}
                className={cn(
                  'py-2.5 px-2.5 align-middle text-[13px] min-w-0 overflow-hidden text-[var(--text)] transition-colors duration-150',
                  rowSurfaceCls,
                  isFirstCell && 'pl-4 rounded-l-[12px]',
                  isLastCell && 'pr-4 rounded-r-[12px]',
                  col.align === 'right' && 'text-right tabular-nums',
                  col.align === 'center' && 'text-center',
                  col.cellClassName
                )}
              >
                {col.renderCell(row)}
              </td>
            );
          })}
        </tr>

        {hasExpand && isExpanded && renderExpandedRow && (
          <tr>
            <td colSpan={totalColSpan} className="pt-1 pb-2 px-0">
              <div className="rounded-[14px] border border-[var(--border)] bg-[var(--surface-elevated)] px-5 py-4 text-[13px] text-[var(--text)]">
                {renderExpandedRow(row)}
              </div>
            </td>
          </tr>
        )}
      </React.Fragment>
    );
  };

  const renderMobileCardItems = (items: T[]) => {
    if (!renderMobileCard) return null;
    return items.map((row) => {
      const id = getRowId(row);
      const isSelected = Boolean(selectedIds?.includes(id));
      const isExpanded = Boolean(expandedIds?.includes(id));
      return (
        <React.Fragment key={id}>
          {renderMobileCard(row, { isSelected, isExpanded })}
        </React.Fragment>
      );
    });
  };

  const desktopVisibilityClass = renderMobileCard ? 'hidden md:block' : 'block';
  const mobileVisibilityClass = 'md:hidden';

  if (isSplitContainers) {
    const primaryIds = rows.map(getRowId);
    const secondaryIds = secondaryRows.map(getRowId);

    return (
      <div ref={containerRef} className={cn('min-w-0 space-y-5', className)}>
        {/* CONTAINER 1: Pesanan Belum Selesai / Perlu Tindakan */}
        <section
          aria-label={primaryGroupLabel || 'Pesanan Belum Selesai'}
          className="rounded-[20px] bg-[var(--surface)] p-4 sm:p-6 min-w-0 overflow-hidden"
        >
          {cardHeaderSlot}

          {primaryGroupLabel && (
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
              <div className="flex items-center gap-2">
                <h2 className="text-[15px] font-semibold text-[var(--text)]">
                  {primaryGroupLabel}
                </h2>
                <span className="inline-flex h-5 min-w-[22px] items-center justify-center rounded-full bg-[var(--accent)] px-2 text-[11px] font-bold tabular-nums text-[var(--accent-fg)]">
                  {rows.length}
                </span>
              </div>
              {primaryGroupSubtitle && (
                <span className="text-[12px] text-[var(--text-muted)]">
                  {primaryGroupSubtitle}
                </span>
              )}
            </div>
          )}

          {/* Mobile cards for Container 1 */}
          {renderMobileCard && (
            <div className={cn(mobileVisibilityClass, 'space-y-2.5')}>
              {rows.length > 0 ? (
                renderMobileCardItems(rows)
              ) : (
                <div className="rounded-[14px] bg-[var(--surface-elevated)] px-4 py-5 text-center text-[13px] text-[var(--text-muted)]">
                  {primaryEmptyMessage}
                </div>
              )}
            </div>
          )}

          {/* Desktop table for Container 1 */}
          <div className={cn(desktopVisibilityClass, 'min-w-0')}>
            <div
              className="min-w-0 overflow-x-auto"
              role="region"
              aria-label={primaryGroupLabel || caption}
            >
              <table
                style={fixedTableStyle}
                className={cn(
                  'w-full text-left border-separate border-spacing-x-0 border-spacing-y-1',
                  fixedLayout && 'table-fixed'
                )}
              >
                <caption className="visually-hidden">{primaryGroupLabel || caption}</caption>
                {renderColGroup()}
                {renderTableHead(primaryIds)}
                <tbody aria-label="Pesanan belum selesai">
                  {rows.length > 0 ? (
                    rows.map((row, idx) => renderDesktopRow(row, idx, false))
                  ) : (
                    <tr>
                      <td
                        colSpan={totalColSpan}
                        className="rounded-[12px] bg-[var(--surface-elevated)] px-4 py-5 text-center text-[13px] text-[var(--text-muted)]"
                      >
                        {primaryEmptyMessage}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* CONTAINER 2: Pesanan Sudah Selesai */}
        {secondaryGroup && secondaryGroup.count > 0 && (
          <section
            aria-label={secondaryGroup.label}
            className="rounded-[20px] bg-[var(--surface)] p-4 sm:p-6 min-w-0 overflow-hidden"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
              <div className="flex items-center gap-2">
                <h2 className="text-[15px] font-semibold text-[var(--text)]">
                  {secondaryGroup.label}
                </h2>
                <span className="inline-flex h-5 min-w-[22px] items-center justify-center rounded-full bg-[var(--badge-purple-bg)] px-2 text-[11px] font-bold tabular-nums text-[var(--badge-purple-fg)]">
                  {secondaryGroup.count}
                </span>
                {secondaryGroup.subtitle && (
                  <span className="hidden sm:inline text-[12px] text-[var(--text-muted)]">
                    · {secondaryGroup.subtitle}
                  </span>
                )}
              </div>

              <button
                type="button"
                aria-expanded={secondaryGroup.isOpen}
                onClick={secondaryGroup.onToggle}
                className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[var(--surface-muted)] px-3.5 text-[12px] font-medium text-[var(--text)] hover:brightness-95 transition-[filter]"
              >
                {secondaryGroup.isOpen ? (
                  <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)]" aria-hidden="true" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5 text-[var(--text-muted)]" aria-hidden="true" />
                )}
                <span>{secondaryGroup.isOpen ? 'Sembunyikan daftar' : 'Tampilkan daftar'}</span>
              </button>
            </div>

            {secondaryGroup.isOpen && (
              <div className="mt-3">
                {renderMobileCard && (
                  <div className={cn(mobileVisibilityClass, 'space-y-2.5')}>
                    {renderMobileCardItems(secondaryRows)}
                  </div>
                )}

                <div className={cn(desktopVisibilityClass, 'min-w-0')}>
                  <div
                    className="min-w-0 overflow-x-auto"
                    role="region"
                    aria-label={secondaryGroup.label}
                  >
                    <table
                      style={fixedTableStyle}
                      className={cn(
                        'w-full text-left border-separate border-spacing-x-0 border-spacing-y-1',
                        fixedLayout && 'table-fixed'
                      )}
                    >
                      <caption className="visually-hidden">{secondaryGroup.label}</caption>
                      {renderColGroup()}
                      {renderTableHead(secondaryIds)}
                      <tbody aria-label={secondaryGroup.label}>
                        {secondaryRows.map((row, idx) => renderDesktopRow(row, idx, true))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </section>
        )}

        {cardFooterSlot}
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={cn(
        'min-w-0 rounded-[20px] bg-[var(--surface)] p-4 sm:p-6 overflow-hidden',
        className
      )}
    >
      {cardHeaderSlot}

      {/* Mobile card list (< 768px) */}
      {renderMobileCard && (
        <div className={cn(mobileVisibilityClass, 'space-y-2.5')}>
          {rows.length > 0 ? (
            renderMobileCardItems(rows)
          ) : secondaryGroup && secondaryRows.length > 0 ? (
            <div className="rounded-[12px] bg-[var(--surface-elevated)] px-3 py-3 text-center text-[12px] text-[var(--text-muted)]">
              {primaryEmptyMessage}
            </div>
          ) : null}

          {secondaryGroup && secondaryGroup.count > 0 && (
            <div className="pt-2 space-y-2">
              <button
                type="button"
                aria-expanded={secondaryGroup.isOpen}
                onClick={secondaryGroup.onToggle}
                className="w-full min-h-[40px] flex items-center justify-between rounded-[12px] bg-[var(--surface-muted)] px-3.5 py-2 text-left text-[12px] font-semibold text-[var(--text)]"
              >
                <span className="inline-flex items-center gap-1.5">
                  {secondaryGroup.isOpen ? (
                    <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <ChevronRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  )}
                  <span>
                    {secondaryGroup.label} ({secondaryGroup.count})
                  </span>
                </span>
                <span className="font-normal text-[var(--text-muted)]">
                  {secondaryGroup.isOpen ? 'Sembunyikan' : 'Tampilkan'}
                </span>
              </button>

              {secondaryGroup.isOpen && renderMobileCardItems(secondaryRows)}
            </div>
          )}
        </div>
      )}

      {/* Desktop semantic table */}
      <div className={cn(desktopVisibilityClass, 'min-w-0')}>
        <div
          className="min-w-0 overflow-x-auto"
          role="region"
          aria-label={caption}
        >
          <table
            style={fixedTableStyle}
            className={cn(
              'w-full text-left border-separate border-spacing-x-0 border-spacing-y-1',
              fixedLayout && 'table-fixed'
            )}
          >
            <caption className="visually-hidden">{caption}</caption>
            {renderColGroup()}
            {renderTableHead()}

            <tbody aria-label="Perlu tindakan">
              {rows.length > 0 ? (
                rows.map((row, idx) => renderDesktopRow(row, idx, false))
              ) : secondaryGroup && secondaryRows.length > 0 ? (
                <tr>
                  <td
                    colSpan={totalColSpan}
                    className="rounded-[12px] bg-[var(--surface-elevated)] px-4 py-3 text-center text-[12px] text-[var(--text-muted)]"
                  >
                    {primaryEmptyMessage}
                  </td>
                </tr>
              ) : null}
            </tbody>

            {secondaryGroup && secondaryGroup.count > 0 && (
              <tbody aria-label={secondaryGroup.label}>
                <tr>
                  <td colSpan={totalColSpan} className="pt-3 pb-1 px-0">
                    <button
                      type="button"
                      aria-expanded={secondaryGroup.isOpen}
                      onClick={secondaryGroup.onToggle}
                      className="w-full h-10 px-4 flex items-center justify-between rounded-[12px] bg-[var(--surface-muted)] text-left text-[12.5px] font-semibold text-[var(--text)]"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        {secondaryGroup.isOpen ? (
                          <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
                        ) : (
                          <ChevronRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                        )}
                        <span>
                          {secondaryGroup.label} ({secondaryGroup.count})
                        </span>
                      </span>
                      <span className="font-normal text-[12px] text-[var(--text-muted)]">
                        {secondaryGroup.isOpen ? 'Sembunyikan' : 'Tampilkan'}
                      </span>
                    </button>
                  </td>
                </tr>
                {secondaryGroup.isOpen &&
                  secondaryRows.map((row, idx) => renderDesktopRow(row, idx, true))}
              </tbody>
            )}
          </table>
        </div>
      </div>

      {cardFooterSlot}
    </div>
  );
}
