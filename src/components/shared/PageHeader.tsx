'use client';

import React from 'react';
import { cn } from '@/lib/utils';

export interface PageHeaderProps {
  title: string;
  summary?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}

export default function PageHeader({ title, summary, actions, className }: PageHeaderProps) {
  return (
    <header
      className={cn(
        'flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between min-h-[48px] sm:min-h-[52px] pb-3 mb-4 sm:pb-4 sm:mb-5',
        className
      )}
    >
      <div className="min-w-0">
        <h1
          id="page-main-heading"
          tabIndex={-1}
          className="text-[22px] sm:text-[24px] leading-tight font-semibold tracking-[-0.02em] text-[var(--text)]"
        >
          {title}
        </h1>
        {summary && (
          <p className="mt-1 text-[13px] text-[var(--text-muted)] tabular-nums truncate">
            {summary}
          </p>
        )}
      </div>

      {actions && (
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {actions}
        </div>
      )}
    </header>
  );
}
