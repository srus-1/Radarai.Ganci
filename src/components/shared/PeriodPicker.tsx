'use client';

import React, { useId } from 'react';
import { Calendar, ChevronDown } from 'lucide-react';
import { cn, formatMonthLabel } from '@/lib/utils';

export interface PeriodPickerProps {
  value: string;
  onChange: (month: string) => void;
  months: string[];
  label?: string;
  includeAllOption?: boolean;
  allLabel?: string;
  id?: string;
  className?: string;
}

export default function PeriodPicker({
  value,
  onChange,
  months,
  label = 'Periode',
  includeAllOption = false,
  allLabel = 'Semua periode',
  id,
  className,
}: PeriodPickerProps) {
  const generatedId = useId();
  const selectId = id || generatedId;

  return (
    <div className={cn('inline-flex items-center gap-2', className)}>
      <label htmlFor={selectId} className="visually-hidden">
        {label}
      </label>
      <div className="relative inline-flex items-center">
        <Calendar
          className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 pointer-events-none"
          aria-hidden="true"
        />
        <select
          id={selectId}
          aria-label={label}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="appearance-none h-[38px] pl-9 pr-8 rounded-[10px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] text-[13px] font-medium text-[var(--text)] hover:border-[var(--control-border)] transition-colors"
        >
          {includeAllOption && <option value="ALL">{allLabel}</option>}
          {months.map((m) => (
            <option key={m} value={m}>
              {formatMonthLabel(m)}
            </option>
          ))}
        </select>
        <ChevronDown
          className="w-3.5 h-3.5 text-[var(--text-secondary)] absolute right-2.5 pointer-events-none"
          aria-hidden="true"
        />
      </div>
    </div>
  );
}
