'use client';

import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  HelpCircle,
  Package,
  Palette,
  Printer,
  Scissors,
} from 'lucide-react';
import {
  STATUS_STYLE,
  StatusIconName,
  StatusMeta,
  StatusStyleMode,
  StatusTone,
  isQuietNormalStatus,
} from '@/lib/status';
import { cn } from '@/lib/utils';

const TONE_CLASSES: Record<StatusTone, string> = {
  green: 'bg-[var(--badge-green-bg)] text-[var(--badge-green-fg)]',
  amber: 'bg-[var(--badge-amber-bg)] text-[var(--badge-amber-fg)]',
  blue: 'bg-[var(--badge-blue-bg)] text-[var(--badge-blue-fg)]',
  red: 'bg-[var(--badge-red-bg)] text-[var(--badge-red-fg)]',
  neutral: 'bg-[var(--badge-neutral-bg)] text-[var(--badge-neutral-fg)]',
};

export function getStatusChipToneClasses(
  meta: StatusMeta,
  styleMode: StatusStyleMode = STATUS_STYLE
): string {
  if (styleMode === 'quiet-normal' && isQuietNormalStatus(meta.value)) {
    return 'bg-transparent text-[var(--status-green-ink)] px-1.5 hover:bg-[var(--surface-muted)]';
  }
  if (meta.value === 'BELUM_LUNAS') {
    return 'bg-[var(--badge-orange-bg)] text-[var(--badge-orange-fg)]';
  }
  if (meta.value === 'DP') {
    return 'bg-[var(--badge-blue-bg)] text-[var(--badge-blue-fg)]';
  }
  if (meta.value === 'ANTREAN' || meta.value === 'FINISHING') {
    return 'bg-[var(--badge-purple-bg)] text-[var(--badge-purple-fg)]';
  }
  if (meta.value === 'SIAP_KIRIM') {
    return 'bg-[var(--badge-amber-bg)] text-[var(--badge-amber-fg)]';
  }
  return TONE_CLASSES[meta.tone];
}

export function StatusIcon({
  name,
  className,
}: {
  name: StatusIconName;
  className?: string;
}) {
  const cls = cn('w-3.5 h-3.5 shrink-0', className);
  switch (name) {
    case 'check':
      return <CheckCircle2 className={cls} strokeWidth={2.1} aria-hidden="true" />;
    case 'clock':
      return <Clock className={cls} strokeWidth={2.1} aria-hidden="true" />;
    case 'alert':
      return <AlertTriangle className={cls} strokeWidth={2.1} aria-hidden="true" />;
    case 'palette':
      return <Palette className={cls} strokeWidth={2.1} aria-hidden="true" />;
    case 'printer':
      return <Printer className={cls} strokeWidth={2.1} aria-hidden="true" />;
    case 'sparkles':
      return <Scissors className={cls} strokeWidth={2.1} aria-hidden="true" />;
    case 'package':
      return <Package className={cls} strokeWidth={2.1} aria-hidden="true" />;
    default:
      return <HelpCircle className={cls} strokeWidth={2.1} aria-hidden="true" />;
  }
}

export interface StatusChipProps {
  meta: StatusMeta;
  options?: StatusMeta[];
  onSelect?: (nextValue: string) => void;
  ariaLabel?: string;
  listboxLabel?: string;
  suffix?: string;
  styleMode?: StatusStyleMode;
  className?: string;
  disabled?: boolean;
}

export default function StatusChip({
  meta,
  options,
  onSelect,
  ariaLabel,
  listboxLabel = 'Pilih status',
  suffix,
  styleMode = STATUS_STYLE,
  className,
  disabled = false,
}: StatusChipProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number; placeAbove: boolean }>({
    top: 0,
    left: 0,
    placeAbove: false,
  });
  const [activeIndex, setActiveIndex] = useState(0);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const listId = useId();

  const isEditable = Boolean(options && options.length > 0 && onSelect && !disabled);

  const computeCoords = useCallback(() => {
    if (!triggerRef.current || typeof window === 'undefined') return;
    const rect = triggerRef.current.getBoundingClientRect();
    const menuWidth = 204;
    const viewportWidth = document.documentElement.clientWidth || window.innerWidth;
    const viewportHeight = document.documentElement.clientHeight || window.innerHeight;
    const estimatedHeight = Math.min(250, (options?.length ?? 4) * 38 + 14);
    const spaceBelow = viewportHeight - rect.bottom;
    const placeAbove = spaceBelow < estimatedHeight + 12 && rect.top > estimatedHeight + 12;
    const maxLeft = Math.max(12, viewportWidth - menuWidth - 12);
    const left = Math.min(Math.max(12, rect.left), maxLeft);
    const top = placeAbove ? rect.top - 4 : rect.bottom + 4;
    setCoords({ top, left, placeAbove });
  }, [options]);

  const openMenu = () => {
    if (!isEditable || !options) return;
    const currentIdx = Math.max(
      0,
      options.findIndex((o) => o.value === meta.value)
    );
    setActiveIndex(currentIdx);
    computeCoords();
    setIsOpen(true);
  };

  useEffect(() => {
    if (!isOpen) return;

    const timer = requestAnimationFrame(() => {
      optionRefs.current[activeIndex]?.focus();
    });

    const handleOutside = (e: PointerEvent) => {
      const target = e.target as Node;
      if (
        !triggerRef.current?.contains(target) &&
        !listRef.current?.contains(target)
      ) {
        setIsOpen(false);
      }
    };

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    const handleScrollOrResize = () => setIsOpen(false);

    document.addEventListener('pointerdown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    window.addEventListener('resize', handleScrollOrResize);
    window.addEventListener('scroll', handleScrollOrResize, true);
    return () => {
      cancelAnimationFrame(timer);
      document.removeEventListener('pointerdown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('scroll', handleScrollOrResize, true);
    };
  }, [isOpen, activeIndex]);

  const handleListKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!options || options.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = (activeIndex + 1) % options.length;
      setActiveIndex(next);
      optionRefs.current[next]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prev = (activeIndex - 1 + options.length) % options.length;
      setActiveIndex(prev);
      optionRefs.current[prev]?.focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      setActiveIndex(0);
      optionRefs.current[0]?.focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      const last = options.length - 1;
      setActiveIndex(last);
      optionRefs.current[last]?.focus();
    }
  };

  const baseCls = cn(
    'inline-flex h-[26px] items-center gap-1.5 rounded-full px-2.5 text-[12px] font-semibold whitespace-nowrap transition-[filter,background-color] duration-150',
    getStatusChipToneClasses(meta, styleMode),
    className
  );

  if (!isEditable) {
    return (
      <span className={baseCls}>
        <StatusIcon name={meta.iconName} />
        <span>{meta.label}</span>
        {suffix && <span className="opacity-85 font-mono-num text-[11px]">{suffix}</span>}
      </span>
    );
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          if (isOpen) {
            setIsOpen(false);
          } else {
            openMenu();
          }
        }}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={isOpen ? listId : undefined}
        aria-label={ariaLabel || `${meta.label}, ubah status`}
        className={cn(
          baseCls,
          'touch-target-44 hover:brightness-95 active:brightness-90'
        )}
      >
        <StatusIcon name={meta.iconName} />
        <span>{meta.label}</span>
        {suffix && <span className="opacity-85 font-mono-num text-[11px]">{suffix}</span>}
      </button>

      {isOpen &&
        options &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={listRef}
            id={listId}
            role="listbox"
            aria-label={listboxLabel}
            onKeyDown={handleListKeyDown}
            onClick={(e) => e.stopPropagation()}
            style={{
              position: 'fixed',
              top: coords.placeAbove ? undefined : `${coords.top}px`,
              bottom: coords.placeAbove ? `${window.innerHeight - coords.top}px` : undefined,
              left: `${coords.left}px`,
            }}
            className="z-[100] min-w-[200px] max-w-[240px] rounded-[14px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-1.5 popover-shadow"
          >
            {options.map((opt, idx) => {
              const isSelected = opt.value === meta.value;
              return (
                <button
                  key={opt.value}
                  ref={(el) => {
                    optionRefs.current[idx] = el;
                  }}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    setIsOpen(false);
                    if (opt.value !== meta.value) {
                      onSelect?.(opt.value);
                    }
                    triggerRef.current?.focus();
                  }}
                  className={cn(
                    'flex w-full items-center justify-between gap-2 rounded-[10px] px-2.5 py-2 text-left text-[13px] font-medium transition-colors',
                    isSelected
                      ? 'bg-[var(--accent-tint)] text-[var(--accent-ink)] font-semibold'
                      : 'text-[var(--text)] hover:bg-[var(--surface-muted)]'
                  )}
                >
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <span
                      className={cn(
                        'inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full',
                        getStatusChipToneClasses(opt, 'all-filled')
                      )}
                    >
                      <StatusIcon name={opt.iconName} className="w-3 h-3" />
                    </span>
                    <span className="truncate">{opt.label}</span>
                  </span>
                  {isSelected && <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                </button>
              );
            })}
          </div>,
          document.body
        )}
    </>
  );
}
