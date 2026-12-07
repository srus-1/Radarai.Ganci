'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';

export type KpiTone = 'default' | 'accent' | 'amber' | 'red' | 'green';

export interface KpiStripItem {
  id: string;
  label: string;
  value: string;
  supportingText: string;
  primary?: boolean;
  tone?: KpiTone;
  action?: {
    label: string;
    href?: string;
    onClick?: () => void;
  };
}

export interface KpiStripProps {
  items: KpiStripItem[];
  boldNumbers?: boolean;
  className?: string;
}

const VALUE_TONE_CLASSES: Record<KpiTone, string> = {
  default: 'text-[var(--text)]',
  accent: 'text-[var(--accent-ink)]',
  amber: 'text-[var(--status-amber-ink)]',
  red: 'text-[var(--status-red-ink)]',
  green: 'text-[var(--status-green-ink)]',
};

const GRID_COLS_BY_COUNT: Record<number, string> = {
  2: 'grid-cols-2',
  3: 'grid-cols-2 sm:grid-cols-3',
};

const ACTION_CLASS =
  'touch-target-44 inline-flex items-center gap-1 text-[11.5px] sm:text-[12px] font-semibold text-[var(--accent-ink)] hover:underline whitespace-nowrap shrink-0';

function renderKpiAction(action: KpiStripItem['action']) {
  if (!action) return null;
  const content = (
    <>
      <span>{action.label}</span>
      <ArrowRight className="w-3 h-3" aria-hidden="true" />
    </>
  );
  if (action.href) {
    return (
      <Link href={action.href} className={ACTION_CLASS}>
        {content}
      </Link>
    );
  }
  if (action.onClick) {
    return (
      <button type="button" onClick={action.onClick} className={ACTION_CLASS}>
        {content}
      </button>
    );
  }
  return null;
}

export default function KpiStrip({ items, boldNumbers = false, className }: KpiStripProps) {
  const colsClass = GRID_COLS_BY_COUNT[items.length] ?? 'grid-cols-2 xl:grid-cols-4';
  const isOddThreeGrid = items.length === 3;

  return (
    <section aria-label="Ringkasan metrik utama" className={cn('mb-4 sm:mb-5', className)}>
      <div className={cn('grid gap-2.5 sm:gap-4 lg:gap-5', colsClass)}>
        {items.map((item, idx) => (
          <article
            key={item.id}
            className={cn(
              'rounded-[14px] sm:rounded-[16px] bg-[var(--surface)] px-3.5 py-3.5 sm:px-5 sm:py-5 flex flex-col justify-between min-h-[96px] sm:min-h-[118px] min-w-0',
              isOddThreeGrid && idx === 0 && 'col-span-2 sm:col-span-1'
            )}
          >
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 min-w-0">
              <span className="text-[12px] sm:text-[13.5px] font-medium text-[var(--text-secondary)] sm:text-[var(--text)] truncate">
                {item.label}
              </span>
              {renderKpiAction(item.action)}
            </div>

            <div className="mt-2.5 sm:mt-4 flex flex-col gap-1 sm:gap-1.5 min-w-0">
              <div
                title={item.value}
                className={cn(
                  'tabular-nums tracking-[-0.025em] leading-[1.15] truncate',
                  boldNumbers ? 'font-extrabold' : 'font-semibold',
                  item.primary
                    ? 'text-[19px] sm:text-[26px] lg:text-[28px]'
                    : 'text-[18px] sm:text-[24px] lg:text-[26px]',
                  VALUE_TONE_CLASSES[item.tone ?? 'default']
                )}
              >
                {item.value}
              </div>

              <p className="text-[11px] sm:text-[12px] text-[var(--text-muted)] tabular-nums leading-snug line-clamp-2 sm:line-clamp-none sm:truncate">
                {item.supportingText}
              </p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
