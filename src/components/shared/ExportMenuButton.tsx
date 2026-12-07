'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown, FileDown, FileSpreadsheet, FileText, MoreHorizontal } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ExportMenuButtonProps {
  label?: string;
  ariaLabel?: string;
  iconOnly?: boolean;
  onExportExcel: () => void;
  onExportPDF: () => void;
  onExportCSV: () => void;
  className?: string;
}

export default function ExportMenuButton({
  label = 'Unduh laporan',
  ariaLabel,
  iconOnly = false,
  onExportExcel,
  onExportPDF,
  onExportCSV,
  className,
}: ExportMenuButtonProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className={cn('relative inline-block', className)}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={ariaLabel || label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        title={ariaLabel || label}
        className={cn(
          'inline-flex items-center justify-center rounded-full bg-[var(--surface-muted)] text-[13px] font-medium text-[var(--text)] hover:brightness-95 transition-[filter] duration-150',
          iconOnly ? 'h-[38px] w-[38px]' : 'h-[38px] pl-4 pr-2.5 gap-2.5'
        )}
      >
        {iconOnly ? (
          <MoreHorizontal className="w-4 h-4" aria-hidden="true" />
        ) : (
          <>
            <span>{label}</span>
            <span
              aria-hidden="true"
              className="inline-flex h-[18px] w-[18px] items-center justify-center rounded-full bg-[var(--text)] text-[var(--canvas)]"
            >
              <ChevronDown
                className={cn(
                  'w-3 h-3 transition-transform duration-150',
                  open && 'rotate-180'
                )}
              />
            </span>
          </>
        )}
      </button>

      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label="Pilih format unduhan laporan"
          className="absolute right-0 mt-1.5 w-64 rounded-[16px] bg-[var(--surface-elevated)] border border-[var(--border-strong)] popover-shadow p-1.5 z-50 text-left"
        >
          <div className="px-2.5 py-1.5 border-b border-[var(--border)] flex items-center justify-between">
            <span className="text-[12px] font-medium text-[var(--text-muted)]">
              Unduh laporan
            </span>
            <span className="text-[11px] font-medium font-mono-num text-[var(--text-muted)]">
              PDF / XLS / CSV
            </span>
          </div>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onExportPDF();
            }}
            className="w-full flex items-start gap-2.5 px-2.5 py-2 rounded-[10px] hover:bg-[var(--surface-muted)] transition-colors text-left mt-1"
          >
            <FileText className="w-4 h-4 text-[var(--text-muted)] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="min-w-0">
              <div className="text-[13px] font-medium text-[var(--text)]">Unduh PDF (.pdf)</div>
              <p className="text-[12px] text-[var(--text-muted)] leading-snug">
                Laporan owner siap cetak
              </p>
            </div>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onExportExcel();
            }}
            className="w-full flex items-start gap-2.5 px-2.5 py-2 rounded-[10px] hover:bg-[var(--surface-muted)] transition-colors text-left"
          >
            <FileSpreadsheet className="w-4 h-4 text-[var(--text-muted)] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="min-w-0">
              <div className="text-[13px] font-medium text-[var(--text)]">Unduh Excel (.xls)</div>
              <p className="text-[12px] text-[var(--text-muted)] leading-snug">
                Tabel lengkap beserta ringkasan
              </p>
            </div>
          </button>

          <div role="separator" className="my-1 h-px bg-[var(--border)]" />

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onExportCSV();
            }}
            className="w-full flex items-start gap-2.5 px-2.5 py-2 rounded-[10px] hover:bg-[var(--surface-muted)] transition-colors text-left"
          >
            <FileDown className="w-4 h-4 text-[var(--text-muted)] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="min-w-0">
              <div className="text-[13px] font-medium text-[var(--text)]">Unduh CSV (.csv)</div>
              <p className="text-[12px] text-[var(--text-muted)] leading-snug">
                Dataset numerik terstruktur
              </p>
            </div>
          </button>
        </div>
      )}
    </div>
  );
}
