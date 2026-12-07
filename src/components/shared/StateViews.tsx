'use client';

import React from 'react';
import { AlertCircle, FilterX, FolderOpen, Plus, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';

export function SkeletonKpiStrip({ count = 4 }: { count?: 3 | 4 }) {
  return (
    <div
      aria-busy="true"
      aria-label="Memuat ringkasan metrik"
      className={cn(
        'grid gap-2.5 sm:gap-4 lg:gap-5 mb-4 sm:mb-5',
        count === 3 ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-2 xl:grid-cols-4'
      )}
    >
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className={cn(
            'rounded-[14px] sm:rounded-[16px] bg-[var(--surface)] px-3.5 py-3.5 sm:px-5 sm:py-5 min-h-[96px] sm:min-h-[118px] flex flex-col justify-between',
            count === 3 && i === 0 && 'col-span-2 sm:col-span-1'
          )}
        >
          <div className="h-3.5 w-20 sm:w-24 rounded-full bg-[var(--surface-muted)]" />
          <div className="h-6 sm:h-7 w-24 sm:w-32 rounded-lg bg-[var(--surface-muted)] mt-3 sm:mt-4" />
          <div className="h-3 w-28 sm:w-36 rounded-full bg-[var(--surface-muted)] mt-2" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonTable({ rows = 6 }: { rows?: number }) {
  return (
    <div
      aria-busy="true"
      aria-label="Memuat tabel data"
      className="rounded-[20px] bg-[var(--surface)] p-5 sm:p-6 space-y-2"
    >
      <div className="h-8 w-56 rounded-full bg-[var(--surface-muted)] mb-4" />
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className={cn(
            'h-[50px] px-4 rounded-[12px] flex items-center gap-4',
            i % 2 === 0 ? 'bg-[var(--surface-row-odd)]' : 'bg-transparent'
          )}
        >
          <div className="h-4 w-4 rounded bg-[var(--surface-muted)]" />
          <div className="h-4 w-28 rounded-full bg-[var(--surface-muted)]" />
          <div className="h-4 w-40 rounded-full bg-[var(--surface-muted)] flex-1 max-w-[200px]" />
          <div className="h-4 w-36 rounded-full bg-[var(--surface-muted)] flex-1 hidden sm:block" />
          <div className="h-6 w-20 rounded-full bg-[var(--surface-muted)] ml-auto" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonChart() {
  return (
    <div
      aria-busy="true"
      aria-label="Memuat grafik"
      className="rounded-[20px] bg-[var(--surface)] p-5 sm:p-6 h-[310px] flex flex-col justify-between mb-5"
    >
      <div className="flex items-center justify-between">
        <div className="h-5 w-52 rounded-full bg-[var(--surface-muted)]" />
        <div className="h-8 w-28 rounded-full bg-[var(--surface-muted)]" />
      </div>
      <div className="flex-1 mt-4 rounded-[14px] bg-[var(--surface-row-odd)]/70" />
    </div>
  );
}

export interface EmptyStateProps {
  variant: 'empty-data' | 'empty-filter' | 'empty-period';
  title?: string;
  description?: string;
  periodLabel?: string;
  onResetFilter?: () => void;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

const EMPTY_STATE_DEFAULTS = {
  'empty-filter': {
    title: () => 'Tidak ada yang cocok dengan filter',
    description: () => 'Coba ubah kata kunci pencarian atau reset filter aktif.',
  },
  'empty-period': {
    title: (periodLabel?: string) => `Belum ada data pada ${periodLabel || 'periode ini'}`,
    description: (periodLabel?: string) =>
      `Tidak ditemukan transaksi untuk periode ${periodLabel || 'yang dipilih'}.`,
  },
  'empty-data': {
    title: () => 'Belum ada data tercatat',
    description: () => 'Tambahkan entri pertama untuk mulai melacak produksi dan keuangan.',
  },
} as const;

export function EmptyState({
  variant,
  title,
  description,
  periodLabel,
  onResetFilter,
  actionLabel,
  onAction,
  className,
}: EmptyStateProps) {
  const defaults = EMPTY_STATE_DEFAULTS[variant];
  const defaultTitle = defaults.title(periodLabel);
  const defaultDesc = defaults.description(periodLabel);
  const Icon = variant === 'empty-filter' ? FilterX : FolderOpen;

  return (
    <div
      className={cn(
        'rounded-[16px] bg-[var(--surface-elevated)] border border-dashed border-[var(--border-strong)] px-6 py-10 text-center',
        className
      )}
    >
      <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[var(--surface-muted)] text-[var(--text-muted)]">
        <Icon className="w-5 h-5" aria-hidden="true" />
      </div>
      <h2 className="text-[15px] font-semibold text-[var(--text)]">
        {title || defaultTitle}
      </h2>
      <p className="mt-1 text-[13px] text-[var(--text-muted)] max-w-md mx-auto">
        {description || defaultDesc}
      </p>

      {(onResetFilter || (actionLabel && onAction)) && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {variant === 'empty-filter' && onResetFilter && (
            <button
              type="button"
              onClick={onResetFilter}
              className="inline-flex h-[38px] items-center gap-1.5 rounded-full bg-[var(--surface-muted)] px-4 text-[13px] font-medium text-[var(--text)] hover:brightness-95 transition-[filter]"
            >
              Reset filter
            </button>
          )}
          {actionLabel && onAction && (
            <button
              type="button"
              onClick={onAction}
              className="inline-flex h-[38px] items-center gap-2 rounded-full bg-[var(--accent)] pl-4 pr-2.5 text-[13px] font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors"
            >
              <span>{actionLabel}</span>
              <span
                aria-hidden="true"
                className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[var(--accent-fg)] text-[#ffffff]"
              >
                <Plus className="w-3 h-3" strokeWidth={2.6} />
              </span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  className?: string;
}

export function ErrorState({
  title = 'Gagal memuat data',
  message,
  onRetry,
  className,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        'rounded-[16px] border border-[var(--status-red-border)] bg-[var(--status-red-bg)] px-5 py-6 text-center',
        className
      )}
    >
      <div className="mx-auto mb-2.5 flex h-10 w-10 items-center justify-center rounded-full bg-[var(--surface-elevated)] text-[var(--status-red-ink)]">
        <AlertCircle className="w-5 h-5" aria-hidden="true" />
      </div>
      <h2 className="text-[15px] font-semibold text-[var(--status-red-ink)]">{title}</h2>
      <p className="mt-1 text-[13px] text-[var(--status-red-ink)] max-w-md mx-auto">
        {message}
      </p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex h-[36px] items-center gap-1.5 rounded-full bg-[var(--surface-elevated)] px-4 text-[13px] font-semibold text-[var(--status-red-ink)] hover:brightness-95 transition-[filter]"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Coba lagi</span>
        </button>
      )}
    </div>
  );
}
