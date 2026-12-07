'use client';

import React, { useId } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

export type PaginationToken = number | 'ellipsis';

/**
 * Produces a bounded window of page numbers and ellipsis markers so pagination
 * stays compact and readable even with dozens of pages.
 */
export function getPaginationWindow(
  currentPage: number,
  totalPages: number
): PaginationToken[] {
  const safeTotal = Math.max(1, Math.floor(totalPages));
  const safeCurrent = Math.min(safeTotal, Math.max(1, Math.floor(currentPage)));

  if (safeTotal <= 5) {
    return Array.from({ length: safeTotal }, (_, idx) => idx + 1);
  }

  const tokens: PaginationToken[] = [1];
  const windowStart = Math.max(2, safeCurrent - 1);
  const windowEnd = Math.min(safeTotal - 1, safeCurrent + 1);

  if (windowStart > 2) {
    tokens.push('ellipsis');
  }

  for (let page = windowStart; page <= windowEnd; page += 1) {
    tokens.push(page);
  }

  if (windowEnd < safeTotal - 1) {
    tokens.push('ellipsis');
  }

  tokens.push(safeTotal);
  return tokens;
}

export interface TablePaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  rangeStart: number;
  rangeEnd: number;
  pageSize: number;
  pageSizeOptions?: readonly number[];
  itemLabel?: string;
  standalone?: boolean;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  className?: string;
}

export default function TablePagination({
  currentPage,
  totalPages,
  totalItems,
  rangeStart,
  rangeEnd,
  pageSize,
  pageSizeOptions = [10, 25, 50],
  itemLabel = 'data',
  standalone = false,
  onPageChange,
  onPageSizeChange,
  className,
}: TablePaginationProps) {
  const pageSizeSelectId = useId();
  const safeTotalPages = Math.max(1, totalPages);
  const safePage = Math.min(safeTotalPages, Math.max(1, currentPage));
  const tokens = getPaginationWindow(safePage, safeTotalPages);

  return (
    <div
      className={cn(
        'flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between text-[12.5px] text-[var(--text-muted)]',
        standalone
          ? 'rounded-[16px] bg-[var(--surface)] px-3.5 py-3 sm:px-5 sm:py-3.5'
          : 'mt-4 pt-3.5 border-t border-[var(--border)]',
        className
      )}
    >
      {/* Meta info + rows per page */}
      <div className="flex items-center justify-between sm:justify-start gap-3 min-w-0">
        <p className="tabular-nums text-[12.5px] leading-snug truncate">
          <span className="hidden sm:inline">Menampilkan </span>
          <strong className="font-semibold text-[var(--text)]">
            {rangeStart}-{rangeEnd}
          </strong>{' '}
          dari <strong className="font-semibold text-[var(--text)]">{totalItems}</strong>{' '}
          {itemLabel}
        </p>

        <span
          aria-hidden="true"
          className="hidden sm:inline-block h-3.5 w-px bg-[var(--border-strong)] shrink-0"
        />

        <div className="inline-flex items-center gap-1.5 shrink-0">
          <label htmlFor={pageSizeSelectId} className="visually-hidden">
            Jumlah baris per halaman
          </label>
          <div className="relative inline-flex items-center">
            <select
              id={pageSizeSelectId}
              aria-label="Jumlah baris per halaman"
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              className="appearance-none h-9 sm:h-8 rounded-full border border-[var(--border-strong)] bg-[var(--surface-elevated)] pl-3 pr-7 text-[12px] font-semibold font-mono-num text-[var(--text)] hover:border-[var(--control-border)] transition-colors"
            >
              {pageSizeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt} / hal
                </option>
              ))}
            </select>
            <ChevronDown
              className="w-3.5 h-3.5 text-[var(--text-muted)] absolute right-2.5 pointer-events-none"
              aria-hidden="true"
            />
          </div>
        </div>
      </div>

      {/* Mobile compact prev / indicator / next rail (< 640px) */}
      <nav
        aria-label={`Paginasi daftar ${itemLabel}`}
        className="flex sm:hidden items-center justify-between gap-2 pt-2.5 border-t border-[var(--border)]"
      >
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => onPageChange(Math.max(1, safePage - 1))}
          aria-label="Halaman sebelumnya"
          className="inline-flex h-10 min-w-[44px] shrink-0 items-center justify-center gap-1 rounded-full border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-3 min-[400px]:px-3.5 text-[12.5px] font-medium text-[var(--text)] active:bg-[var(--surface-muted)] disabled:opacity-40 transition-colors"
        >
          <ChevronLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="hidden min-[400px]:inline">Sebelumnya</span>
        </button>

        <span
          aria-live="polite"
          className="text-[12.5px] font-semibold font-mono-num text-[var(--text)] px-2 tabular-nums whitespace-nowrap"
        >
          Hal {safePage} / {safeTotalPages}
        </span>

        <button
          type="button"
          disabled={safePage >= safeTotalPages}
          onClick={() => onPageChange(Math.min(safeTotalPages, safePage + 1))}
          aria-label="Halaman berikutnya"
          className="inline-flex h-10 min-w-[44px] shrink-0 items-center justify-center gap-1 rounded-full border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-3 min-[400px]:px-3.5 text-[12.5px] font-medium text-[var(--text)] active:bg-[var(--surface-muted)] disabled:opacity-40 transition-colors"
        >
          <span className="hidden min-[400px]:inline">Berikutnya</span>
          <ChevronRight className="w-4 h-4 shrink-0" aria-hidden="true" />
        </button>
      </nav>

      {/* Desktop & tablet windowed pill rail (>= 640px) */}
      <nav
        aria-label={`Paginasi halaman ${itemLabel}`}
        className="hidden sm:inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] p-1 shrink-0"
      >
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => onPageChange(Math.max(1, safePage - 1))}
          aria-label="Halaman sebelumnya"
          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)] disabled:opacity-35 transition-colors"
        >
          <ChevronLeft className="w-4 h-4" aria-hidden="true" />
        </button>

        {tokens.map((token, idx) => {
          if (token === 'ellipsis') {
            return (
              <span
                key={`ellipsis-${idx}`}
                aria-hidden="true"
                className="inline-flex h-8 min-w-[24px] items-center justify-center text-[12px] text-[var(--text-muted)] select-none"
              >
                …
              </span>
            );
          }

          const active = token === safePage;
          return (
            <button
              key={token}
              type="button"
              aria-current={active ? 'page' : undefined}
              aria-label={`Halaman ${token}`}
              onClick={() => onPageChange(token)}
              className={cn(
                'inline-flex h-8 min-w-[32px] items-center justify-center rounded-full px-2.5 text-[12px] font-mono-num transition-colors',
                active
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-bold'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)] font-medium'
              )}
            >
              {token}
            </button>
          );
        })}

        <button
          type="button"
          disabled={safePage >= safeTotalPages}
          onClick={() => onPageChange(Math.min(safeTotalPages, safePage + 1))}
          aria-label="Halaman berikutnya"
          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)] disabled:opacity-35 transition-colors"
        >
          <ChevronRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </nav>
    </div>
  );
}
